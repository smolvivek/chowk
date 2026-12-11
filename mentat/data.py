"""Loads the published figures, the source list, community notes and optional personas."""
import ast
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
NOTES = ROOT / "community_notes" / "notes.csv"



def _load_states(path=DATA / "states.csv"):
    """The states Mentat Research can simulate: data/states.csv is the one list every part reads.

    To add a state, add its row there and its published figures to data/state_facts.csv;
    tests/test_mentat.py fails if the two disagree.
    """
    with open(path, newline="", encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))
    return ([r["state"] for r in rows],
            {r["state"]: r["code"] for r in rows},
            # An assumption, not a data point: each persona is given the state's main language.
            {r["state"]: r["main_language"] for r in rows},
            # The states a new run starts with. The rest can be chosen.
            [r["state"] for r in rows if r.get("default") == "yes"])


STATES, CODES, LANGUAGE, DEFAULT_STATES = _load_states()

CONFIDENCE = {"seen_myself", "several_people", "published_source"}


def _rows(path):
    with open(path, newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def state_facts(path=DATA / "state_facts.csv"):
    return _rows(path)


def sources(path=DATA / "sources.csv"):
    return _rows(path)


def fact(facts, region, measure, area):
    """Return one published row. A missing figure is an error, never a guess."""
    for row in facts:
        if (row["region"], row["measure"], row["area"]) == (region, measure, area):
            return row
    raise KeyError(f"No published figure for {region} / {measure} / {area}")


def community_notes(path=NOTES):
    """Only complete, attributed notes are used. Nothing is ever filled in."""
    if not Path(path).exists():
        return [], 0
    good, skipped = [], 0
    for row in _rows(path):
        clean = {k: (v or "").strip() for k, v in row.items() if k}
        if (clean.get("state") and clean.get("note")
                and clean.get("source_or_contributor")
                and clean.get("confidence") in CONFIDENCE):
            good.append(clean)
        else:
            skipped += 1
    return good, skipped


def _as_list(value):
    if isinstance(value, list):
        return [str(v).strip() for v in value if str(v).strip()]
    if not value:
        return []
    try:
        parsed = ast.literal_eval(str(value))
        if isinstance(parsed, (list, tuple)):
            return [str(v).strip() for v in parsed if str(v).strip()]
    except (ValueError, SyntaxError):
        pass
    return [p.strip() for p in str(value).split(",") if p.strip()]


def nemotron_count(state, folder=DATA / "personas"):
    path = Path(folder) / f"{state.replace(' ', '_')}.jsonl"
    if not path.exists():
        return 0
    with open(path, encoding="utf-8") as f:
        return sum(1 for line in f if line.strip())


def nemotron_rows(state, folder=DATA / "personas"):
    """Rows saved by scripts/fetch_personas.py, if the user has run it."""
    path = Path(folder) / f"{state.replace(' ', '_')}.jsonl"
    if not path.exists():
        return []
    rows = []
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            if row.get("state") == state:
                row["hobbies_and_interests_list"] = _as_list(row.get("hobbies_and_interests_list"))
                rows.append(row)
    return rows
