"""A small local web server. It only listens on this computer."""
import asyncio
import json
import threading
import time
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from . import brief, data, graph, personas, report
from .engine import MAX_CROWD, Config, Run, build_members, estimate
from .llm import LLMError

WEB = Path(__file__).resolve().parent / "web"
PAGES = {"/": ("index.html", "text/html"), "/app.js": ("app.js", "text/javascript"),
         "/style.css": ("style.css", "text/css")}
MAX_BODY = 96 * 1024
MAX_ROUNDS = 10
PAGE_SIZE = 100
# Rupees per million tokens, Sarvam's introductory price (their docs, 6 Dec 2026), before GST.
SARVAM_PRICE = (10, 25)


class Busy(RuntimeError):
    pass


class App:
    """Holds the current run. All run state is touched only on one asyncio thread."""

    def __init__(self, backend, runs_dir):
        self.backend = backend
        self.runs_dir = Path(runs_dir)
        self.run = None
        self.folder = None
        self.themes = ""
        self.view = None             # what the page shows; rebuilt when the run changes
        self.saved_events = 0
        self.stopping = False
        self.job = {"busy": False, "label": "", "done": 0, "total": 0, "error": ""}
        self._sample = None
        self.loop = asyncio.new_event_loop()
        self.thread = threading.Thread(target=self.loop.run_forever, daemon=True)
        self.thread.start()

    def call(self, coro, timeout=120):
        return asyncio.run_coroutine_threadsafe(coro, self.loop).result(timeout)

    def stop(self):
        self.stopping = True
        if self.run:
            self.run.stop_requested = True
            self.call(self.run.close())
        self.loop.call_soon_threadsafe(self.loop.stop)
        self.thread.join(5)

    def _claim(self, label):
        if self.job["busy"]:
            raise Busy("Still working on the last request")
        self.stopping = False
        self.job = {"busy": True, "label": label, "done": 0, "total": 0, "error": ""}

    def _release(self, error=""):
        self.job.update(busy=False, error=error)

    def _progress(self, label, done, total):
        self.job.update(label=label, done=done, total=total)

    def _save(self):
        """New events are appended; the page view is rebuilt and saved. People are saved once."""
        run = self.run
        if not run:
            return
        with open(self.folder / "events.jsonl", "a", encoding="utf-8") as f:
            for event in run.events[self.saved_events:]:
                f.write(json.dumps(event, ensure_ascii=False) + "\n")
        self.saved_events = len(run.events)
        self.view = {**run.screen(), "report": report.build(run), "themes": self.themes,
                     "folder": str(self.folder), "next_calls": estimate(run.config)["calls"]}
        (self.folder / "summary.json").write_text(
            json.dumps(self.view, ensure_ascii=False, indent=1), encoding="utf-8")

    # ------------------------------------------------------------ operations
    async def meta(self):
        notes, skipped = data.community_notes()
        return {"states": data.STATES, "backend": {
                    "provider": self.backend.provider, "model": self.backend.model,
                    "demo": self.backend.is_demo, "per_minute": self.backend.per_minute},
                "facts": data.state_facts(), "sources": data.sources(),
                "notes": {"used": len(notes), "skipped": skipped},
                "max_crowd": MAX_CROWD,
                "dataset_rows": {s: data.nemotron_count(s) for s in data.STATES}}

    async def preview(self, body):
        """What a run of this size would cost, without building the crowd."""
        config = Config.from_dict({**body, "campaign": body.get("campaign") or "preview"})
        rounds = max(1, min(MAX_ROUNDS, int(body.get("rounds", 1))))
        out = {"people": config.crowd, **estimate(config, rounds)}
        if self.backend.per_minute:
            out["minutes"] = out["calls"] / self.backend.per_minute
        if self.backend.provider == "sarvam":
            out["rupees"] = (out["tokens_in"] * SARVAM_PRICE[0]
                             + out["tokens_out"] * SARVAM_PRICE[1]) / 1e6
        return out

    async def read_brief(self, body):
        """One model call that turns a pasted brief into a list the user then checks."""
        return await asyncio.to_thread(brief.read, body.get("text", ""), self.backend)

    async def read_graph(self, body):
        """One model call that finds links between the confirmed items, with words from the brief."""
        return await asyncio.to_thread(graph.read, body.get("text", ""),
                                       brief.clean(body.get("brief")), self.backend)

    async def ask_report(self, body):
        """A question about the finished rounds, answered from the run's own counts and posts."""
        self._need_run()
        question = " ".join(str(body.get("question") or "").split())
        if not question:
            raise ValueError("Write a question")
        if len(question) > 500:
            raise ValueError("Keep the question under 500 characters")
        if self.backend.is_demo:
            raise ValueError("Questions need a real model. Demo mode has no real text to read.")
        if not self.run.round:
            raise ValueError("Run at least one round first")
        self._claim("Reading the run")
        try:
            system, user, shown = report.ask_prompt(self.run, question)
            reply = await asyncio.to_thread(self.backend.complete, system, user, None, 600)
            self.run.calls += 1
            out = {**report.ask_finish(reply, shown), "question": question}
            with open(self.folder / "questions.jsonl", "a", encoding="utf-8") as f:
                f.write(json.dumps({k: out[k] for k in ("question", "answer")}, ensure_ascii=False) + "\n")
        finally:
            self._release()
        return out

    async def ask(self, body):
        self._need_run()
        try:
            agent = int(body.get("id"))
        except (TypeError, ValueError):
            raise ValueError("Pick an account to ask") from None
        out = await self.run.interview(agent, body.get("question", ""))
        with open(self.folder / "interviews.jsonl", "a", encoding="utf-8") as f:
            f.write(json.dumps({k: out[k] for k in ("question", "answer")} | {"agent": agent},
                               ensure_ascii=False) + "\n")
        return out

    async def start(self, body):
        config = Config.from_dict(body)
        rounds = int(body.get("rounds", 0))
        if not 0 <= rounds <= MAX_ROUNDS:
            raise ValueError(f"Run at most {MAX_ROUNDS} rounds at a time")
        self._claim("Building the crowd")
        asyncio.get_running_loop().create_task(self._do_start(config, rounds))
        return {"started": True}

    async def _do_start(self, config, rounds):
        try:
            if self.run:
                await self.run.close()
                self.run, self.view = None, None
            stamp = time.strftime("%Y%m%d-%H%M%S")
            folder, n = self.runs_dir / stamp, 1
            while folder.exists():
                n += 1
                folder = self.runs_dir / f"{stamp}-{n}"
            folder.mkdir(parents=True)
            members = await asyncio.to_thread(build_members, config)
            run = Run(config, self.backend, folder / "oasis.db", members=members)
            try:
                await run.setup(lambda done, total: self._progress("Opening accounts", done, total))
            except BaseException:
                await run.close()
                raise
            self.run, self.folder, self.themes, self.saved_events = run, folder, "", 0
            with open(folder / "people.jsonl", "w", encoding="utf-8") as f:
                for m in members:
                    f.write(json.dumps(m.as_dict(), ensure_ascii=False) + "\n")
            self._save()
        except Exception as err:             # shown to the user, never swallowed
            self._release(str(err) or type(err).__name__)
            return
        await self._do_rounds(rounds)

    def _need_run(self):
        if not self.run:
            raise ValueError("Start a run first")

    def _need_quiet(self):
        if self.job["busy"]:
            raise Busy("Still working on the last request")

    async def rounds(self, body):
        self._need_run()
        count = int(body.get("rounds", 1))
        if not 1 <= count <= MAX_ROUNDS:
            raise ValueError(f"Run between 1 and {MAX_ROUNDS} rounds at a time")
        self._claim("Starting")
        asyncio.get_running_loop().create_task(self._do_rounds(count))
        return {"started": True}

    async def _do_rounds(self, count):
        error = ""
        try:
            for _ in range(count):
                if self.stopping:
                    break
                number = self.run.round + 1
                self._progress(f"Round {number}", 0, 0)
                try:
                    await self.run.run_round(lambda stage, done, total, n=number:
                                             self._progress(f"Round {n}, {stage}", done, total))
                finally:
                    self.themes = ""
                    self._save()
        except Exception as err:
            error = str(err) or type(err).__name__
        finally:
            self._release(error)

    async def halt(self, body):
        self.stopping = True
        if self.run:
            self.run.stop_requested = True
        return {"stopping": True}

    async def brand(self, body):
        self._need_run()
        self._claim("Brand move")
        try:
            await self.run.brand_move(str(body.get("kind", "")), body.get("text", ""), body.get("post_id"))
            self._save()
        finally:
            self._release()
        return self.snapshot()

    async def summarise(self, body):
        self._need_run()
        if self.backend.is_demo:
            raise ValueError("Themes need a real model. Demo mode has no real text to summarise.")
        system, user, count = report.themes_prompt(self.run)
        if not count:
            raise ValueError("Nobody has written anything yet")
        self._claim("Reading the replies")
        try:
            self.themes = await asyncio.to_thread(self.backend.complete, system, user, None, 900)
            self.run.calls += 1
            self._save()
        finally:
            self._release()
        return {"themes": self.themes}

    def snapshot(self):
        """Safe to call from any thread, so progress shows even while a big round is busy."""
        return {"run": self.view, "job": dict(self.job)}

    async def person(self, agent_id):
        self._need_run()
        if not 0 <= agent_id < len(self.run.members):
            raise ValueError("No such account")
        events = [e for e in self.run.events if e["agent"] == agent_id]
        return {"member": self.run.members[agent_id].as_dict(), "events": events[-30:]}

    async def people(self, state, page):
        if self.run:
            members, sample = self.run.members, False
        else:
            if self._sample is None:
                self._sample = personas.build(data.STATES, 33)
            members, sample = self._sample, True
        rows = [m for m in members if m.kind != "brand" and (not state or m.state == state)]
        pages = max(1, -(-len(rows) // PAGE_SIZE))
        page = max(0, min(page, pages - 1))
        return {"sample": sample, "total": len(rows), "page": page, "pages": pages,
                "rows": [m.as_dict() for m in rows[page * PAGE_SIZE:(page + 1) * PAGE_SIZE]]}

    async def download(self, kind):
        self._need_run()
        self._need_quiet()
        if kind == "md":
            return report.markdown(self.run, self.themes)
        full = self.run.export()
        full["report"] = report.build(self.run)
        return json.dumps(full, ensure_ascii=False)


def make_handler(app):
    posts = {"/api/preview": app.preview, "/api/start": app.start, "/api/round": app.rounds,
             "/api/brand": app.brand, "/api/summary": app.summarise, "/api/stop": app.halt,
             "/api/brief": app.read_brief, "/api/ask": app.ask,
             "/api/graph": app.read_graph, "/api/question": app.ask_report}

    class Handler(BaseHTTPRequestHandler):
        server_version = "chowk"

        def log_message(self, *args):
            pass

        def _send(self, status, body, kind="application/json", extra=None):
            if not isinstance(body, (bytes, str)):
                body = json.dumps(body, ensure_ascii=False)
            raw = body.encode() if isinstance(body, str) else body
            self.send_response(status)
            self.send_header("Content-Type", f"{kind}; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            for key, value in (extra or {}).items():
                self.send_header(key, value)
            self.end_headers()
            self.wfile.write(raw)

        def _local(self):
            """Refuse other host names, so a web page elsewhere cannot reach this server."""
            port = self.server.server_address[1]
            if self.headers.get("Host") in (f"127.0.0.1:{port}", f"localhost:{port}"):
                return True
            self._send(403, {"error": "This server only answers on this computer"})
            return False

        def _fail(self, err):
            status = 409 if isinstance(err, Busy) else \
                400 if isinstance(err, (ValueError, TypeError, KeyError)) else \
                502 if isinstance(err, LLMError) else 500
            self._send(status, {"error": str(err) or type(err).__name__})

        def do_GET(self):
            if not self._local():
                return
            url = urllib.parse.urlsplit(self.path)
            path, query = url.path, dict(urllib.parse.parse_qsl(url.query))
            try:
                if path in PAGES:
                    name, kind = PAGES[path]
                    self._send(200, (WEB / name).read_bytes(), kind)
                elif path == "/api/meta":
                    self._send(200, app.call(app.meta()))
                elif path == "/api/state":
                    self._send(200, app.snapshot())
                elif path == "/api/person":
                    self._send(200, app.call(app.person(int(query.get("id", -1)))))
                elif path == "/api/people":
                    self._send(200, app.call(app.people(query.get("state", ""), int(query.get("page", 0)))))
                elif path in ("/api/report.md", "/api/report.json"):
                    kind = path.rsplit(".", 1)[1]
                    self._send(200, app.call(app.download(kind), 400),
                               "text/markdown" if kind == "md" else "application/json",
                               {"Content-Disposition": f'attachment; filename="simulated-report.{kind}"'})
                else:
                    self._send(404, {"error": "Not found"})
            except Exception as err:
                self._fail(err)

        def do_POST(self):
            if not self._local():
                return
            handler = posts.get(self.path)
            if not handler:
                return self._send(404, {"error": "Not found"})
            if self.headers.get("Content-Type", "").split(";")[0].strip() != "application/json":
                return self._send(415, {"error": "Send JSON"})
            try:
                length = int(self.headers.get("Content-Length", 0))
                if not 0 <= length <= MAX_BODY:
                    return self._send(413, {"error": "Too large"})
                body = json.loads(self.rfile.read(length) or b"{}")
                if not isinstance(body, dict):
                    raise ValueError("Send a JSON object")
                self._send(200, app.call(handler(body), 400))   # themes can be slow
            except Exception as err:
                self._fail(err)

    return Handler


def make_server(app, port):
    return ThreadingHTTPServer(("127.0.0.1", port), make_handler(app))
