"""Builds src/data/plan-words.json from IELTS_B2_C1_Vocabulary_1500_Enriched.csv.

The CSV is a damaged export: some rows are wrapped in extra quotes, list separators contain stray
quotes (`;"`), the "Topic day" column is 1 everywhere, and the Russian example translation is
sometimes split on commas. This script repairs those rows, then splits the 1500 rows into DAYS
equal days in file order (each head term stays next to its collocations).

Run: python3 scripts/build-plan.py [path/to/IELTS_B2_C1_Vocabulary_1500_Enriched.csv]
"""
import csv
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "IELTS_B2_C1_Vocabulary_1500_Enriched.csv"
DAYS = 30
SOURCE = "IELTS B2–C1 vocabulary (1500)"


def clean(line: str) -> str:
    if line.startswith('"') and not line.startswith('""'):
        line = line[1:]
        line = line[:-1] if line.endswith('"') else line
        line = line.replace('""', '"')
    else:
        line = line.replace('"";"', "; ")
    return line.replace('";"', "; ").replace(';" ', "; ").replace('"; ', "; ")


def tidy(s: str) -> str:
    s = s.replace('"', "").replace("  ", " ")
    return re.sub(r"\s+", " ", s).strip()


raw = SRC.open(encoding="utf-8-sig", newline="").read()
rows = []
for line in raw.split("\r\n")[1:]:
    if not line.strip():
        continue
    f = next(csv.reader([clean(line)]))
    if len(f) < 14:
        raise SystemExit(f"row too short: {line[:80]}")
    rows.append({
        "no": int(f[2]),
        "topic": f[1].strip(),
        "term": tidy(f[3]),
        "translation": tidy(f[4]),
        "synonyms": [tidy(x) for x in re.split(r";", f[5]) if tidy(x)],
        "example": tidy(f[6]),
        "exampleTranslation": tidy(", ".join(x.strip() for x in f[7:len(f) - 7])),
        "collocation": f[-6].strip() == "Collocation",
    })

assert [r["no"] for r in rows] == list(range(1, 1501)), "row numbers are not 1..1500"

per_day = len(rows) // DAYS
out = []
for i, r in enumerate(rows):
    multi = len(r["term"].split()) > 1
    out.append({
        "term": r["term"],
        "translation": r["translation"],
        "example": r["example"],
        "exampleTranslation": r["exampleTranslation"],
        "synonyms": r["synonyms"],
        "topic": r["topic"],
        "type": "collocation" if (r["collocation"] or multi) else "word",
        "core": not r["collocation"],
        "day": min(DAYS, i // per_day + 1),
        "source": SOURCE,
    })

dest = ROOT / "src" / "data" / "plan-words.json"
dest.write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
print(len(out), "items,", DAYS, "days,", per_day, "per day;", sum(1 for o in out if o["type"] == "word"), "single words")
