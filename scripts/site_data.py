"""Builds the data files the website reads, from the repo's own data and engine.

Run from the repository root:  python scripts/site_data.py
Nothing here is typed in by hand except the engine-only timings, which are the measurements
listed in the README ("Long runs" and the size table).
"""
import csv
import json
import pathlib
import re
import subprocess

from mentat import engine

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "site" / "data"

# Rupees per million tokens, read off the README table (every row works out to about this).
RUPEES_PER_MILLION = 12.6
CROWDS = (1000, 3000, 10000, 30000, 100000)
ROUNDS = (1, 3, 5, 10, 20, 40, 60)


def facts():
    rows = list(csv.DictReader(open(ROOT / "data" / "state_facts.csv", encoding="utf-8")))
    for row in rows:
        row["value"] = float(row["value"])
    return rows


def estimates():
    out = []
    for crowd in CROWDS:
        for rounds in ROUNDS:
            e = engine.estimate(engine.Config(campaign="x", crowd=crowd), rounds)
            out.append({"crowd": crowd, "rounds": rounds, "calls": e["calls"],
                        "tokens_in": e["tokens_in"], "tokens_out": e["tokens_out"]})
    return {"rupees_per_million_tokens": RUPEES_PER_MILLION, "calls_per_minute": 60, "rows": out}


def test_count():
    text = (ROOT / "tests" / "test_mentat.py").read_text(encoding="utf-8")
    return len(re.findall(r"^\s+def test_", text, flags=re.M))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rows = facts()
    (OUT / "facts.json").write_text(json.dumps(rows, indent=1), encoding="utf-8")
    (OUT / "estimates.json").write_text(json.dumps(estimates(), indent=1), encoding="utf-8")
    lines = sum(len(p.read_text(encoding="utf-8").splitlines()) for p in (ROOT / "mentat").glob("*.py"))
    commits = subprocess.run(["git", "rev-list", "--count", "HEAD"], cwd=ROOT, capture_output=True,
                             text=True).stdout.strip()
    stats = {
        "tests": test_count(),
        "facts": len(rows),
        "sources": sum(1 for _ in open(ROOT / "data" / "sources.csv", encoding="utf-8")) - 1,
        "python_lines": lines,
        "commits": int(commits or 0),
        # Engine only, demo mode, 10,000 people, 2-core 8 GB machine (README, "Long runs").
        "timings_10k": [{"round": 1, "seconds": 0.9}, {"round": 10, "seconds": 2.9},
                        {"round": 20, "seconds": 3.8}, {"round": 30, "seconds": 6.4},
                        {"round": 40, "seconds": 9.1}],
        "timings_note": "13,868 posts and 1.3 GB peak memory",
        # README table "Different fact sheets"
        "fact_sheets": [{"crowd": 1000, "sheets": 934}, {"crowd": 10000, "sheets": 5717},
                        {"crowd": 100000, "sheets": 14336}],
    }
    (OUT / "stats.json").write_text(json.dumps(stats, indent=1), encoding="utf-8")
    print(stats["tests"], "tests;", stats["facts"], "facts;", lines, "lines")


if __name__ == "__main__":
    main()
