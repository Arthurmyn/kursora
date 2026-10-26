"""Converts IELTS_45_day_vocabulary_plan.xlsx into src/data/plan-words.json.

The sheet lists 2250 rows over 45 days, but only the rows labelled "New" are
first appearances (440 unique words); "Review" rows are repeats. We keep the
unique words in sheet order and split them evenly across DAYS study days.
Run: python3 scripts/build-plan.py
"""
import json
import pathlib
import openpyxl

DAYS = 7
root = pathlib.Path(__file__).resolve().parent.parent
wb = openpyxl.load_workbook(root / "IELTS_45_day_vocabulary_plan.xlsx", data_only=True)
ws = wb["45-Day Vocabulary"]

seen, words = set(), []
for day, topic, no, term, ru, ex, src, status, *_ in ws.iter_rows(min_row=2, values_only=True):
    if status != "New" or not term:
        continue
    key = term.strip().lower()
    if key in seen:
        continue
    seen.add(key)
    words.append({"term": term.strip(), "translation": (ru or "").strip(), "example": (ex or "").strip(),
                  "topic": "General" if (topic or "").startswith("Review") else (topic or "General").strip(), "source": (src or "").strip()})

n = len(words)
base, extra = divmod(n, DAYS)  # the first `extra` days get one more word
i = 0
for d in range(1, DAYS + 1):
    size = base + (1 if d <= extra else 0)
    for w in words[i:i + size]:
        w["day"] = d
    i += size

out = root / "src" / "data" / "plan-words.json"
out.write_text(json.dumps(words, ensure_ascii=False, indent=0), encoding="utf-8")
print(n, "words;", [sum(1 for w in words if w["day"] == d) for d in range(1, DAYS + 1)])
