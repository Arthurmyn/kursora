"""Builds the speaking question bank from the PDFs in Full-files.zip.

Usage: python3 scripts/build-speaking.py /path/to/Full-files.zip

Reads (via PyMuPDF):
  - the two CDIELTSsources weekly PDFs: Part 1 topics with questions, and Part 2 cue cards with Part 3 questions
  - the "PART 1 / PART 2 / PART 3" guide PDFs: copied to public/speaking-guides/ and linked to their topic;
    Part 2 cue cards and Part 3 questions are also read from them.
Writes src/data/speaking.json.
"""
import json
import pathlib
import re
import shutil
import sys
import zipfile

import fitz

ROOT = pathlib.Path(__file__).resolve().parent.parent
GUIDES = ROOT / "public" / "speaking-guides"


def fix(raw: str) -> str:
    try:
        return raw.encode("cp437").decode("utf-8")
    except Exception:
        return raw


def slug(s: str) -> str:
    s = s.lower().replace("’", "'")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def pdf_text(data: bytes) -> str:
    d = fitz.open(stream=data, filetype="pdf")
    return "\n".join(p.get_text() for p in d)


HEAD = re.compile(r"^(CD IELTS|FOCUS SPEAKING|@CDIELTSsources|© CDIELTSsources|\d{2})$")


def weekly(text: str):
    """Returns (part1 topics, part2 cards) from a CDIELTSsources weekly PDF."""
    part1, cards = [], []
    mode = None
    cur = None
    last = None  # the last bullet list being continued
    for raw in text.split("\n"):
        line = raw.strip()
        if not line or HEAD.match(line):
            continue
        if line.startswith("--- page"):
            continue
        if re.match(r"^Part 1:", line):
            mode = "p1"
            cur = last = None
            continue
        if re.match(r"^Part 2 & 3", line):
            mode = "p2"
            cur = last = None
            continue
        if mode == "p1":
            if line.startswith(("–", "-", "•")):
                q = line.lstrip("–-• ").strip()
                if cur:
                    cur["questions"].append(q)
                    last = cur["questions"]
            elif last is not None and cur and not re.match(r"^[A-Z][A-Za-z ,&'’/-]{2,45}$", line.rstrip("?")) or (last is not None and cur and line[0].islower()):
                last[-1] += " " + line
            else:
                cur = {"topic": line, "questions": []}
                part1.append(cur)
                last = None
        elif mode == "p2":
            if line.startswith("Describe"):
                cur = {"title": line, "points": [], "part3": []}
                cards.append(cur)
                last = None
                bucket = None
            elif cur is None:
                continue
            elif line in ("You should say:", "PART 3 QUESTIONS"):
                last = None
            elif line.startswith("•"):
                cur["points"].append(line.lstrip("• ").strip())
                last = cur["points"]
            elif line.startswith(("–", "-")):
                cur["part3"].append(line.lstrip("–- ").strip())
                last = cur["part3"]
            elif last:
                last[-1] += " " + line
            else:
                cur["title"] += " " + line  # wrapped title
    return part1, cards


def main():
    z = zipfile.ZipFile(sys.argv[1])
    files = {fix(i.filename).split("/")[-1]: i for i in z.infolist() if not i.filename.startswith("__MACOSX") and not i.is_dir()}
    part1, cards = {}, {}
    for name, info in files.items():
        if re.search(r"(?i)speaking( prediction)?\.pdf$", name) and "CDIELTS" in name:
            p1, c = weekly(pdf_text(z.read(info)))
            for t in p1:
                if t["questions"]:
                    part1.setdefault(norm(t["topic"]), {**t, "source": "CD IELTS weekly"})
            for card in c:
                if card["points"]:
                    cards.setdefault(norm(card["title"]), {**card, "source": "CD IELTS weekly"})

    GUIDES.mkdir(parents=True, exist_ok=True)
    for f in GUIDES.glob("*.pdf"):
        f.unlink()

    def add_guide(name, info):
        out = f"{slug(name.replace('.pdf', ''))}.pdf"
        (GUIDES / out).write_bytes(z.read(info))
        return f"/speaking-guides/{out}"

    p3_topics = []
    for name, info in sorted(files.items()):
        m = re.match(r"PART\s*([123])\s*[_ ]+\s*(.*)\.pdf$", name)
        if not m:
            continue
        part, label = m.group(1), re.sub(r"\s*\((?:Sep|May)[^)]*\)?\s*$", "", m.group(2).replace(" ", " ").replace("┬á", " ")).strip(" _")
        label = re.sub(r"\s*\(?(Sep|May)[^)]*$", "", label).strip()
        text = pdf_text(z.read(info))
        lines = [l.strip() for l in text.split("\n")]
        if part == "1":
            key = norm(label)
            hit = next((k for k in part1 if k == key or k.startswith(key) or key.startswith(k)), None)
            guide = add_guide(name, info)
            if hit:
                part1[hit]["guide"] = guide
            else:
                print("part1 guide without topic:", label)
        elif part == "2":
            q = next((i for i, l in enumerate(lines) if l.lower().startswith("you should say")), None)
            title = None
            if q is not None:
                for j in range(q - 1, max(q - 6, -1), -1):
                    if lines[j].lower().startswith("describe"):
                        title = lines[j]
                        # a wrapped title continues on following lines before "You should say"
                        k = j + 1
                        while k < q:
                            title += " " + lines[k]
                            k += 1
                        break
            pts = []
            if q is not None:
                for l in lines[q + 1:q + 14]:
                    if re.match(r"^[—–•-]\s*", l):
                        pts.append(re.sub(r"^[—–•-]\s*", "", l))
                    elif pts and l and not l.isupper() and not re.match(r"^(Recommended|PART|IELTS|[A-Z][a-z]+ [A-Z])", l) and len(l) < 70 and not pts[-1].endswith((".", "?")) and l[0].islower():
                        pts[-1] += " " + l
                    elif pts:
                        break
            if q is not None and not pts:
                # second layout: "1" / text / "2" / text ...
                i, cur_pt = q + 1, None
                while i < min(q + 24, len(lines)):
                    l = lines[i]
                    if re.fullmatch(r"[1-6]", l):
                        cur_pt = len(pts)
                        pts.append("")
                    elif re.match(r"^C\s*O\s*N\s*T\s*E\s*N\s*T\s*S", l):
                        break
                    elif cur_pt is not None and l:
                        pts[cur_pt] = (pts[cur_pt] + " " + l).strip()
                    i += 1
            if title and pts:
                guide = add_guide(name, info)
                cards.setdefault(norm(title), {"title": title, "points": pts, "part3": [], "source": "Og'abek Bekmurodov guide", "guide": guide})
                cards[norm(title)]["guide"] = guide
            else:
                print("part2 not parsed:", label, "| title:", title, "| pts:", len(pts))
        else:
            qs, cur = [], None
            for l in lines:
                if re.match(r"^IDEAS", l):
                    cur = None
                m2 = re.match(r"^(\d+)\.\s+(.*)", l)
                if m2 and int(m2.group(1)) == len(qs) + 1:
                    cur = m2.group(2)
                    qs.append(cur)
                    continue
                if cur is not None and l and not l.startswith(("IDEAS", "—", "USEFUL", "@", "Ogabek", "--- page")):
                    qs[-1] += " " + l
                elif l.startswith(("IDEAS", "—")):
                    cur = None
            title = next((l for l in lines if l.upper().startswith("PART 3")), "")
            topic = re.sub(r"(?i)^part 3\s*[|:—-]\s*", "", title)
            topic = re.sub(r"\s*\(.*?\)\s*$", "", topic).title() if topic else label
            qs = [re.sub(r"\s*Question Type:.*$", "", re.sub(r"\s+", " ", q)).strip() for q in qs if len(q) > 8]
            if qs:
                p3_topics.append({"topic": topic or label, "questions": qs, "source": "Og'abek Bekmurodov guide", "guide": add_guide(name, info)})
            else:
                print("part3 not parsed:", label)

    out = {
        "part1": [{"id": f"p1-{slug(t['topic'])}", **t} for t in part1.values()],
        "part2": [{"id": f"p2-{slug(c['title'])[:48]}", **c} for c in cards.values()],
        "part3": [{"id": f"p3-{slug(t['topic'])}", **t} for t in p3_topics],
    }
    for k in ("part1", "part2"):
        for item in out[k]:
            item.setdefault("guide", None)
    dest = ROOT / "src" / "data" / "speaking.json"
    dest.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print({k: len(v) for k, v in out.items()}, "guides:", len(list(GUIDES.glob("*.pdf"))))


main()
