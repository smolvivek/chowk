"""Save a sample of NVIDIA Nemotron-Personas-India (CC BY 4.0) for the chosen states.

Run on your own computer, from the project folder:
    pip install datasets
    python scripts/fetch_personas.py

The people in this dataset are synthetic. Not yet run against the real dataset.
"""
import csv
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _states():
    with open(os.path.join(ROOT, "data", "states.csv"), newline="", encoding="utf-8-sig") as f:
        return [r["state"] for r in csv.DictReader(f)]


STATES = _states()          # data/states.csv is the one list
PER_STATE = 35000           # enough for a crowd of 100,000 across three states
COLUMNS = ("state", "sex", "age", "zone", "occupation", "education_level", "district",
           "marital_status", "hobbies_and_interests_list")
FOLDER = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "personas")


def sample(rows, states=STATES, per_state=PER_STATE):
    out = {s: [] for s in states}
    for r in rows:
        s = r.get("state")
        try:
            adult = 18 <= int(r.get("age")) <= 49
        except (TypeError, ValueError):
            adult = False
        if adult and s in out and len(out[s]) < per_state:
            out[s].append({k: r[k] for k in COLUMNS if k in r})
            if all(len(v) >= per_state for v in out.values()):
                break
    return out


if __name__ == "__main__":
    from datasets import load_dataset

    rows = load_dataset("nvidia/Nemotron-Personas-India", split="en_IN", streaming=True)
    os.makedirs(FOLDER, exist_ok=True)
    for state, items in sample(rows).items():
        path = os.path.join(FOLDER, f"{state.replace(' ', '_')}.jsonl")
        with open(path, "w", encoding="utf-8") as f:
            for r in items:
                f.write(json.dumps(r, ensure_ascii=False, default=str) + "\n")
        print(state, len(items), "->", path)
        if not items:
            print("No rows matched; check how the dataset spells this state.")
