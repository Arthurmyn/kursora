"""Converts a reading-test HTML file (the "FULL READING.html" format) into the
JSON schema used by the app (src/lib/tests/types.ts).

Usage: python3 scripts/build-reading-test.py "reading/FULL READING.html" reading-full-1 "Full Reading Test 1"

Only content is extracted (passages, questions, answer key). The password gate,
promo banner and the original page script are not carried over.
"""
import html as htmllib
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import describe as D

src_path = pathlib.Path(sys.argv[1])
test_id = sys.argv[2]
title = sys.argv[3]
root = pathlib.Path(__file__).resolve().parent.parent
text = src_path.read_text(encoding="utf-8")


def js_object(name: str, end: str) -> dict:
    m = re.search(r"const " + name + r" = (.*?)" + re.escape(end), text, re.S)
    if not m:
        raise SystemExit(f"could not find {name}")
    return json.loads(m.group(1))


answers = js_object("answerKey", ";\n\n  const passages")
passages = js_object("passages", ";\n\n  const q =")
q = js_object("q", ";\n\n  const state")


def conv(s: str) -> str:
    s = re.sub(r"\$\{textInput\((\d+)\)\}", r"{{\1}}", s)
    s = s.replace("<br><br>", "\n\n").replace("<br>", "\n")
    s = re.sub(r"</?b>", "**", s)
    s = re.sub(r"<[^>]+>", "", s)
    return htmllib.unescape(s).strip()


def render_src(name: str) -> str:
    m = re.search(r"function " + name + r"\(\)\{(.*?)\n  \}\n", text, re.S)
    if not m:
        raise SystemExit(f"could not find {name}")
    return m.group(1)


def instructions(src: str):
    return [
        {"type": "instructions", "title": conv(t), "text": conv(b)}
        for t, b in re.findall(r'<span class="q-title">(.*?)</span><br>(.*?)</div>', src, re.S)
    ]


def select(items, options):
    return {"type": "select", "items": [{"n": n, "text": t} for n, t in items], "options": options}


TFNG = ["TRUE", "FALSE", "NOT GIVEN"]
LETTERS = ["A", "B", "C", "D", "E", "F"]

q1, q2, q3 = render_src("renderQ1"), render_src("renderQ2"), render_src("renderQ3")

# ---- Part 1
ins = instructions(q1)
rows = [[conv(a), conv(b)] for a, b in re.findall(r"<tr><td>(.*?)</td><td>(.*?)</td></tr>", q1, re.S)]
part1 = [ins[0], {"type": "table", "head": ["Date", "Details"], "rows": rows}, ins[1], select(q["p1tf"], TFNG)]

# ---- Part 2
ins = instructions(q2)
summ = re.search(r'<div class="section-title">(.*?)</div>\s*<div class="summary-box">(.*?)</div>', q2, re.S)
multi = re.findall(r'checkboxGroup\((\d+),(\d+),"(.*?)",q\.(\w+)\)', q2)
part2 = [
    ins[0], select(q["p2match"], LETTERS),
    ins[1], {"type": "summary", "heading": conv(summ.group(1)), "text": conv(summ.group(2))},
    ins[2], {"type": "multi", "start": int(multi[0][0]), "end": int(multi[0][1]), "title": htmllib.unescape(multi[0][2]), "options": q[multi[0][3]]},
    ins[3], {"type": "multi", "start": int(multi[1][0]), "end": int(multi[1][1]), "title": htmllib.unescape(multi[1][2]), "options": q[multi[1][3]]},
]

# ---- Part 3
ins = instructions(q3)
summ = re.search(r'<div class="summary-box">(.*?)</div>', q3, re.S)
part3 = [
    ins[0], {"type": "list", "title": "List of People", "items": q["peopleList"]}, select(q["p3people"], LETTERS),
    ins[1], {"type": "summary", "text": conv(summ.group(1))},
    ins[2], select(q["p3tf"], TFNG),
]


def part(key, blocks, rng):
    p = passages[key]
    return {
        "range": rng,
        "passage": {
            "title": p["title"], "sub": p["sub"], "time": p["time"],
            "paras": [{"letter": l, "text": t} if l else {"text": t} for l, t in p["paras"]],
        },
        "blocks": blocks,
    }


out = {
    "id": test_id,
    "section": "reading",
    "title": title,
    "subtitle": " · ".join(passages[k]["sub"] for k in ("1", "2", "3")),
    "source": src_path.name,
    "description": D.describe("reading", "full", text, title),
    "minutes": 60,
    "total": 40,
    "parts": [part("1", part1, [1, 13]), part("2", part2, [14, 27]), part("3", part3, [28, 40])],
    "answers": answers,
}

# Sanity checks: every question number 1..40 has an answer and a blank/select/multi.
nums = set()
for p in out["parts"]:
    for b in p["blocks"]:
        if b["type"] == "select":
            nums |= {i["n"] for i in b["items"]}
        for s in (b.get("text", ""), *[c for r in b.get("rows", []) for c in r]):
            nums |= {int(n) for n in re.findall(r"\{\{(\d+)\}\}", s)}
        if b["type"] == "multi":
            nums |= set(range(b["start"], b["end"] + 1))
assert nums == set(range(1, 41)), sorted(set(range(1, 41)) - nums)
assert set(map(int, answers)) == set(range(1, 41))

dest = root / "src" / "data" / "tests" / f"{test_id}.json"
dest.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print("wrote", dest, "-", len(nums), "questions")
