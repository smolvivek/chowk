"""What the live screen draws: the people on the map and what each of them did, in order."""
import json
import math
import sqlite3
from pathlib import Path

MAP = Path(__file__).resolve().parent / "web" / "india-map.json"
ACTIONS = ("ignore", "like", "repost", "reply", "quote", "post")
SHOWN = 2000      # a bigger crowd is sampled evenly; a browser cannot animate 100,000 people


def sample(members, kind):
    """Every account we scripted, and an even sample of the people."""
    people = [m for m in members if kind(m) == "persona"]
    step = max(1, math.ceil(len(people) / SHOWN))
    return [m for m in members if kind(m) != "persona"] + people[::step]


def person(m):
    """One account, from its saved form."""
    facts = {f["key"]: f["value"] for f in m["facts"]}
    return [m["agent_id"], m["kind"], m["state"], m["handle"],
            facts.get("gender", ""), facts.get("age", ""), facts.get("area", "")]


def row(event, author, campaign):
    return [event["round"], event["agent"], ACTIONS.index(event["action"]), author,
            event["sentiment"], event["text"], int(event["target"] == campaign)]


def verdict(report):
    """The report's own headline mood about the ad, so both screens say the same thing.
    None for runs saved before that was counted."""
    weighted = (report or {}).get("weighted") or {}
    if weighted.get("mood") and all("ad_mood" in s for s in report.get("states", [])):
        return weighted["mood"]
    return None


def head(name, config, model, members, total):
    geo = json.loads(MAP.read_text(encoding="utf-8"))
    return {"id": name, "brand": config["brand_name"], "ad": config["campaign"], "demo": model["demo"],
            "total": total, "people": [person(m) for m in members],
            "states": {k: [v["d"], v["box"], v["pt"]] for k, v in geo["states"].items()}}


def current(run, name, have, since):
    """The run in memory. `have` is the run the page already holds, `since` how many events of it."""
    stream = run.stream[since if have == name else 0:]
    since = since if have == name else 0
    chosen = sample(list(run.members), lambda m: m.kind)
    shown = {m.agent_id for m in chosen}
    out = {"next": since + len(stream),
           "events": [row(e, author, run.campaign_id) for e, author in stream
                      if e["agent"] in shown and e["action"] in ACTIONS]}
    if have != name:
        config = {"brand_name": run.config.brand_name, "campaign": run.config.campaign}
        out["head"] = head(name, config, run.model(), [m.as_dict() for m in chosen], len(run.personas))
    return out


def saved(folder):
    """A finished run, read back from its folder."""
    try:
        summary = json.loads((folder / "summary.json").read_text(encoding="utf-8"))
        members = [json.loads(l) for l in (folder / "people.jsonl").read_text(encoding="utf-8").splitlines()]
        events = [json.loads(l) for l in (folder / "events.jsonl").read_text(encoding="utf-8").splitlines()]
        db = sqlite3.connect((folder / "oasis.db").resolve().as_uri() + "?mode=ro", uri=True)
        try:
            authors = dict(db.execute("select post_id, user_id from post"))
        finally:
            db.close()
    except (OSError, sqlite3.Error):
        raise ValueError("That run has nothing saved to replay") from None
    campaign = next((p["id"] for p in summary["posts"] if p.get("label") == "campaign"), 1)
    chosen = sample(members, lambda m: m["kind"])
    shown = {m["agent_id"] for m in chosen}
    return {"head": head(folder.name, summary["config"], summary["model"], chosen, summary["people"]),
            "events": [row(e, authors.get(e["target"]), campaign) for e in events
                       if e["agent"] in shown and e["action"] in ACTIONS],
            "next": len(events), "verdict": verdict(summary.get("report")),
            "job": {"busy": False, "label": "", "done": 0, "total": 0, "error": ""}}
