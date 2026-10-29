"""Builds the writing tasks and study materials from Full-files.zip.

Usage: python3 scripts/build-writing.py /path/to/Full-files.zip

- "Writing Mock NNN.pdf": page 1 is Task 1 (with its chart as an image), page 2 is Task 2.
  Written to src/data/writing.json, chart images to public/writing/.
- Study guides (docx / long PDF) are copied to public/materials/ unchanged.
"""
import json
import pathlib
import re
import sys
import zipfile

import fitz

ROOT = pathlib.Path(__file__).resolve().parent.parent
MATERIALS = [
    ("I’m Task 1 and Task 1 is me! .pdf", "Task 1 handbook: trends, comparisons, maps, processes", "PDF", "writing"),
    ("Trend Graphs -3.docx", "Trend graphs: language and structures", "DOCX", "writing"),
    ("map-2.docx", "Maps: vocabulary and formulas", "DOCX", "writing"),
    ("Process.docx", "Processes: formulas with examples", "DOCX", "writing"),
    ("comparative graphs.docx", "Comparative graphs: grammar and language", "DOCX", "writing"),
    ("Study Plan .pdf", "IELTS 9.0 Reading & Listening study plan", "PDF", "reading"),
]


def fix(raw):
    try:
        return raw.encode("cp437").decode("utf-8")
    except Exception:
        return raw


def block(text: str, start_pat: str, end_pat: str):
    lines = [l.strip() for l in text.split("\n")]
    out, on = [], False
    for l in lines:
        if re.search(start_pat, l, re.I):
            on = True
            continue
        if on and re.search(end_pat, l, re.I):
            break
        if on and l and not re.fullmatch(r"\d+", l) and "Shokirov" not in l:
            out.append(l)
    # join wrapped lines into paragraphs: a blank line was dropped, so split at sentence-ending lines
    paras, cur = [], ""
    for l in out:
        cur = (cur + " " + l).strip()
        if re.search(r"[.?!:]$", l) and (len(cur) > 60 or l.endswith(":")):
            paras.append(cur)
            cur = ""
    if cur:
        paras.append(cur)
    return paras


def main():
    z = zipfile.ZipFile(sys.argv[1])
    files = {fix(i.filename).split("/")[-1]: i for i in z.infolist() if not i.filename.startswith("__MACOSX") and not i.is_dir()}
    (ROOT / "public" / "writing").mkdir(parents=True, exist_ok=True)
    (ROOT / "public" / "materials").mkdir(parents=True, exist_ok=True)

    tests = []
    for name in sorted(n for n in files if re.match(r"Writing Mock \d+\.pdf", n)):
        num = re.search(r"(\d+)", name).group(1)
        doc = fitz.open(stream=z.read(files[name]), filetype="pdf")
        t1 = block(doc[0].get_text(), r"you should spend about 20 minutes", r"write at least 150")
        t2 = block(doc[1].get_text(), r"you should spend about 40 minutes", r"write at least 250")
        img = None
        imgs = doc[0].get_images(full=True)
        if imgs:
            pix = fitz.Pixmap(doc, imgs[0][0])
            if pix.n - pix.alpha >= 4:
                pix = fitz.Pixmap(fitz.csRGB, pix)
            img = f"/writing/mock-{num}-task1.png"
            pix.save(ROOT / "public" / img.lstrip("/"))
        # drop the generic Task 1 instruction from the description, keep it separately
        generic = [p for p in t1 if p.lower().startswith("summar")]
        desc = [p for p in t1 if not p.lower().startswith("summar")]
        tests.append({
            "id": f"writing-mock-{num}",
            "title": f"Writing Mock {num}",
            "source": name,
            "task1": {"prompt": desc, "instruction": generic[0] if generic else "Summarise the information by selecting and reporting the main features, and make comparisons where relevant.", "image": img, "minWords": 150, "minutes": 20},
            "task2": {"prompt": t2, "minWords": 250, "minutes": 40},
        })
        if not desc or not t2:
            print("check parse:", name, desc[:1], t2[:1])

    (ROOT / "src" / "data" / "writing.json").write_text(json.dumps(tests, ensure_ascii=False, indent=1), encoding="utf-8")
    mats = []
    for fname, title, kind, where in MATERIALS:
        key = next((n for n in files if n.replace("’", "'") == fname.replace("’", "'")), None)
        if not key:
            print("material missing:", fname)
            continue
        safe = re.sub(r"[^a-zA-Z0-9]+", "-", fname.rsplit(".", 1)[0]).strip("-").lower() + "." + fname.rsplit(".", 1)[1]
        data = z.read(files[key])
        (ROOT / "public" / "materials" / safe).write_bytes(data)
        mats.append({"title": title, "kind": kind, "section": where, "href": f"/materials/{safe}", "sizeMB": round(len(data) / 1048576, 1)})
    (ROOT / "src" / "data" / "materials.json").write_text(json.dumps(mats, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(tests), "writing tests;", len(mats), "materials")


main()
