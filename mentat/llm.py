"""The voices. Any chat model, or a demo mode that only rolls dice."""
import http.client
import json
import os
import random
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

PRESETS = {
    # provider: (default base URL, default model)
    "demo": ("", "none"),
    "sarvam": ("https://api.sarvam.ai/v1", "sarvam-105b-conversations"),
    "openai": ("https://api.openai.com/v1", ""),
    "anthropic": ("https://api.anthropic.com", "claude-haiku-5-5"),
}


class LLMError(RuntimeError):
    pass


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):  # never forward a key elsewhere
        return None


def _plain_status(code):
    if code in (401, 403):
        return "The model provider rejected your API key. Check MENTAT_API_KEY in your .env file."
    if code == 402:
        return "The model provider says the account needs credit."
    if code == 404:
        return "The model provider does not know that model or address. Check MENTAT_MODEL in your .env file."
    if code == 429:
        return "The model provider says you are calling too often or are out of quota. Wait, then try again."
    if code >= 500:
        return "The model provider is having trouble. Try again in a few minutes."
    return "The model provider refused the request."


def _post(url, headers, body, timeout=180, retries=4, pause=2.0):
    handlers = [_NoRedirect()]
    if urllib.parse.urlsplit(url).hostname in ("127.0.0.1", "localhost", "::1"):
        handlers.append(urllib.request.ProxyHandler({}))
    opener = urllib.request.build_opener(*handlers)
    request = urllib.request.Request(
        url, data=json.dumps(body).encode(), method="POST",
        headers={"Content-Type": "application/json", **headers})
    for attempt in range(retries + 1):
        try:
            with opener.open(request, timeout=timeout) as response:
                return json.loads(response.read().decode())
        except urllib.error.HTTPError as err:
            detail = err.read().decode(errors="replace")[:300]
            if err.code not in (429, 500, 502, 503, 529) or attempt == retries:
                raise LLMError(f"{_plain_status(err.code)} (Model server said {err.code}: {detail})") from err
            wait = (err.headers or {}).get("Retry-After", "")
            if pause and wait.isdigit():
                time.sleep(min(int(wait), 60))
        except (OSError, http.client.HTTPException) as err:   # includes URLError, timeouts
            if attempt == retries:
                reason = getattr(err, "reason", err)
                why = "It took too long to answer." if isinstance(reason, TimeoutError) else \
                    "Nothing is answering at that address." if isinstance(reason, ConnectionRefusedError) else \
                    "Check your internet connection."
                raise LLMError(f"Could not reach the model server. {why} "
                               "The address is set by MENTAT_PROVIDER or MENTAT_BASE_URL in your .env file.") from err
        except json.JSONDecodeError as err:
            raise LLMError("Model server sent something that is not JSON") from err
        time.sleep(pause * (attempt + 1))


class Demo:
    """No model. Picks actions at random so the machinery can be tried for free."""
    provider = "demo"
    model = "none"
    is_demo = True
    per_minute = 0
    parallel = 4

    def complete(self, system, user, meta=None, max_tokens=0):
        out = []
        for account in (meta or {}).get("accounts", []):
            rng = random.Random(account["seed"])
            handle, ids = account["handle"], account["post_ids"]
            action = rng.choices(["ignore", "like", "repost", "reply", "quote", "post"],
                                 [60, 15, 6, 13, 4, 2])[0]
            if not ids:
                action = "ignore"
            one = {"account": handle, "action": action, "sentiment": None, "topic": "demo",
                   "used_facts": []}
            if action not in ("ignore", "post"):
                one["post_id"] = rng.choice(ids)
            if action in ("reply", "quote", "post"):
                one["text"] = f"[demo placeholder {action} from {handle} - no model connected]"
            out.append(one)
        return json.dumps({"decisions": out})


class _Remote:
    is_demo = False
    per_minute = 0
    parallel = 8

    def _count(self, usage, into, out):
        """Add up the tokens the provider says were used."""
        try:
            self.usage = {"in": self.usage["in"] + int(usage[into]),
                          "out": self.usage["out"] + int(usage[out])}
        except (KeyError, TypeError, ValueError):
            pass


class OpenAICompatible(_Remote):
    def __init__(self, provider, base_url, model, api_key, pause=2.0):
        self.provider, self.base_url, self.model = provider, base_url.rstrip("/"), model
        self._key, self._pause = api_key, pause
        self.usage = {"in": 0, "out": 0}

    def complete(self, system, user, meta=None, max_tokens=500):
        headers = {"Authorization": f"Bearer {self._key}"} if self._key else {}
        # api.openai.com renamed the limit; other compatible servers use the older name.
        limit = "max_completion_tokens" if "//api.openai.com" in self.base_url else "max_tokens"
        data = _post(f"{self.base_url}/chat/completions", headers, {
            "model": self.model, limit: max_tokens,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
        }, pause=self._pause)
        self._count(data.get("usage"), "prompt_tokens", "completion_tokens")
        try:
            return data["choices"][0]["message"]["content"] or ""
        except (KeyError, IndexError, TypeError) as err:
            raise LLMError("Model reply had no message in it") from err


class Anthropic(_Remote):
    provider = "anthropic"

    def __init__(self, base_url, model, api_key, pause=2.0):
        self.base_url, self.model = base_url.rstrip("/"), model
        self._key, self._pause = api_key, pause
        self.usage = {"in": 0, "out": 0}

    def complete(self, system, user, meta=None, max_tokens=500):
        data = _post(f"{self.base_url}/v1/messages",
                     {"x-api-key": self._key, "anthropic-version": "2023-06-01"},
                     {"model": self.model, "max_tokens": max_tokens, "system": system,
                      "messages": [{"role": "user", "content": user}]}, pause=self._pause)
        self._count(data.get("usage"), "input_tokens", "output_tokens")
        try:
            return "".join(b["text"] for b in data["content"] if b.get("type") == "text")
        except (KeyError, TypeError) as err:
            raise LLMError("Model reply had no text in it") from err


def read_env_file(path):
    values = {}
    if Path(path).exists():
        for line in Path(path).read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, value = line.split("=", 1)
                values[key.strip()] = value.strip().strip("\"'")
    return values


def from_settings(settings=None):
    """Settings come from MENTAT_* environment variables or the .env file only."""
    if settings is None:
        settings = read_env_file(Path(__file__).resolve().parent.parent / ".env")
        settings.update({k: v for k, v in os.environ.items() if k.startswith("MENTAT_")})
    provider = (settings.get("MENTAT_PROVIDER") or "demo").lower()
    if provider not in PRESETS:
        raise LLMError(f"MENTAT_PROVIDER must be one of {', '.join(PRESETS)}")
    if provider == "demo":
        return Demo()
    base, model = PRESETS[provider]
    base = settings.get("MENTAT_BASE_URL") or base
    model = settings.get("MENTAT_MODEL") or model
    key = settings.get("MENTAT_API_KEY", "")
    if not model:
        raise LLMError("Set MENTAT_MODEL to the model you want to use")
    local = urllib.parse.urlsplit(base).hostname in ("127.0.0.1", "localhost", "::1")
    if not key and not local:
        raise LLMError("Set MENTAT_API_KEY in your .env file")
    if not local and not base.startswith("https://"):
        raise LLMError("MENTAT_BASE_URL must use https unless it is on this computer")
    backend = Anthropic(base, model, key) if provider == "anthropic" \
        else OpenAICompatible(provider, base, model, key)
    try:
        # Sarvam's pay-as-you-go plan allows 60 chat calls a minute (their docs, Dec 2026).
        backend.per_minute = int(settings.get("MENTAT_CALLS_PER_MINUTE") or
                                 (60 if provider == "sarvam" else 0))
        backend.parallel = max(1, min(64, int(settings.get("MENTAT_PARALLEL_CALLS") or 8)))
    except ValueError:
        raise LLMError("MENTAT_CALLS_PER_MINUTE and MENTAT_PARALLEL_CALLS must be numbers") from None
    return backend


def parse_json(text):
    """Pull the first JSON object out of a model reply."""
    text = re.sub(r"<think>.*?</think>", "", text or "", flags=re.S)
    decoder = json.JSONDecoder()
    for match in re.finditer(r"\{", text):
        try:
            value, _ = decoder.raw_decode(text[match.start():])
        except json.JSONDecodeError:
            continue
        if isinstance(value, dict):
            return value
    raise ValueError("no JSON object in the reply")


def parse_decisions(text, handles):
    """Map each asked-for account to its decision, salvaging what a cut-off reply holds."""
    text = re.sub(r"<think>.*?</think>", "", text or "", flags=re.S)
    first = parse_json(text)
    found = first.get("decisions") if isinstance(first.get("decisions"), list) else None
    if found is None:
        decoder, found = json.JSONDecoder(), []
        for match in re.finditer(r"\{", text):
            try:
                value, _ = decoder.raw_decode(text[match.start():])
            except json.JSONDecodeError:
                continue
            if isinstance(value, dict) and "account" in value:
                found.append(value)
        if not found and len(handles) == 1 and "action" in first:
            found = [{**first, "account": handles[0]}]
    out = {}
    for item in found:
        if isinstance(item, dict):
            handle = str(item.get("account", "")).strip().lstrip("@")
            if handle in handles:
                out.setdefault(handle, item)
    if not out:
        raise ValueError("no decision for any account in the reply")
    return out
