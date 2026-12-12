"""Imports the third-party test HTML files from a zip into the app.

Usage: python3 scripts/import-full-files.py /path/to/Full-files.zip

- Copies each test to public/tests/<section>/<slug>.html (files over 4 MB, which embed
  their audio, go to public/tests-local/ instead: gitignored, so Vercel deploys stay small).
- Adds two one-line scripts: a storage shim (first) and a reporter that sends the score to the app when the test finishes.
- Writes src/data/tests/embedded.json (the catalogue the app reads).
Tests are kept exactly as their authors made them, including their own password screens.
"""
import hashlib
import html as htmllib
import json
import pathlib
import re
import sys
import zipfile

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import describe as D

ROOT = pathlib.Path(__file__).resolve().parent.parent
BIG = 4 * 1024 * 1024
REPORTER = '<script src="/kursora-reporter.js"></script>'
SHIM = '<script src="/kursora-shim.js"></script>'


def fix_name(raw: str) -> str:
    try:
        return raw.encode("cp437").decode("utf-8")
    except Exception:
        return raw


def slug(s: str) -> str:
    s = re.sub(r"\[@?[^\]]*\]", "", s)
    s = re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower()
    return s or "test"


def title_of(text: str) -> str:
    m = re.search(r"<title>(.*?)</title>", text, re.S)
    return htmllib.unescape(m.group(1)).strip() if m else ""


def strip_data(t: str) -> str:
    return re.sub(r"data:[a-z/+\-]+;base64,[A-Za-z0-9+/=]+", "DATA", t)


def classify(name: str, title: str):
    n = name.lower()
    both = (n + " " + title.lower())
    if "registration" in n:
        return None
    if n.startswith("full cdi mock") or n.startswith("full mock"):
        return "mock", "full"
    if "listening" in both:
        return "listening", "full"
    if re.search(r"full reading|volume 10 test|3 passages|master template|full test|reading test 4", both) and "passage" not in n.replace("passages", ""):
        return "reading", "full"
    if "reading" in both or "passage" in both:
        return "reading", "passage"
    return None


def is_cdi(name: str) -> bool:
    return bool(re.search(r"cdielts|cdi mock", name.lower())) or name.startswith("С")


def clean_title(t: str) -> str:
    t = re.sub(r"\s*[|·]\s*@?CDIELTSsources\s*$", "", t, flags=re.I)
    t = re.sub(r"^\s*(?:CD IELTS|IELTS)\s*[—–·-]\s*", "", t)
    t = re.sub(r"\s*[—–-]\s*CDIELTSsources\s*$", "", t, flags=re.I)
    return t.strip(" ·—–-")


def passage_topic(sub: str) -> str:
    t = sub
    for pat in (
        r"^(?:·\s*)?(?:CDI\s+)?(?:IELTS\s+)?(?:Academic\s+)?Reading(?:\s+(?:Test|Passage\s*\d))?\s*[–—·-]\s*",
        r"^Passage\s*\d\s*[–—·-]\s*",
    ):
        t = re.sub(pat, "", t.strip())
    return t.strip()


def nice_title(section: str, name: str, title: str) -> str:
    base = re.sub(r"\.html$", "", name)
    base = re.sub(r"\[@?[^\]]*\]|@\w+", "", base).strip()
    cdi = is_cdi(name)
    num = re.search(r"\((\d+)\)", base)
    if section == "mock":
        m = re.search(r"(\d+)", base)
        return f"Full Mock Test {m.group(1)}" if m else base.title()
    if section == "listening":
        m = re.search(r"test\s*(\d+)", title, re.I) if cdi else None
        if m:
            return f"CDI Listening Test {m.group(1)}"
        if "volume 10" in name.lower():
            return "CDI Listening · Volume 10"
        base = re.sub(r"(?i)full listening", "Listening", base)
        base = re.sub(r"(?i)ielts ", "", base)
        return re.sub(r"\s+", " ", base).strip()
    if cdi:
        t = clean_title(title)
        t = re.sub(r"(?i)^cdielts ?sources\s*[—–-]\s*", "", t)
        t = re.sub(r"(?i)^ielts academic reading\s*[—–-]\s*", "", t)
        t = re.sub(r"(?i)reading test\s*·\s*", "", t)
        label = f"CDI Reading · {t}" if t else "CDI Reading"
        return f"{label} ({num.group(1)})" if num else label
    base = re.sub(r"(?i)full reading", "Reading", base)
    base = re.sub(r"(?i)^reading test (\d+)", r"Reading Test \1", base)
    base = re.sub(r"(?i)^reading test", "Reading Test", base)
    base = re.sub(r"(?i)^passage", "Passage", base)
    return re.sub(r"\s+", " ", base).strip()


def subtitle_of(text: str, title: str) -> str:
    subs = re.findall(r'"sub"\s*:\s*"([^"]+)"', text)
    if subs:
        return " · ".join(subs[:3])
    t = clean_title(title)
    t = re.sub(r"(?i)^(full\s+)?(cdi\s+)?(reading|listening)\s+(test|mock test)?\s*[\d·—–-]*\s*", "", t) if False else t
    bad = ("blog", "you should spend", "mock test", "full cdi", "full reading", "full listening", "reading test", "master template")
    return "" if (not t or any(b in t.lower() for b in bad) and len(t) < 60) or t.lower().startswith("you should") else t


def natural(s: str):
    return [int(p) if p.isdigit() else p.lower() for p in re.split(r"(\d+)", s)]


def main():
    zpath = pathlib.Path(sys.argv[1])
    import shutil
    for d in ("tests", "tests-local"):
        shutil.rmtree(ROOT / "public" / d, ignore_errors=True)
    z = zipfile.ZipFile(zpath)
    seen, entries = {}, []
    for info in sorted(z.infolist(), key=lambda i: natural(fix_name(i.filename))):
        raw = fix_name(info.filename)
        if raw.startswith("__MACOSX") or info.is_dir() or not raw.lower().endswith(".html"):
            continue
        data = z.read(info)
        text = data.decode("utf-8", errors="replace")
        name = raw.split("/")[-1]
        title = title_of(strip_data(text))
        cls = classify(name, title)
        if not cls:
            print("skip   ", name)
            continue
        section, group = cls
        digest = hashlib.sha1(data).hexdigest()
        if digest in seen:
            print("dup    ", name, "=", seen[digest])
            continue
        if re.fullmatch(r"full reading\.html", name.lower()):
            print("native ", name, "(already built in as reading-full-1)")
            continue
        seen[digest] = name
        sid = f"{section}-{slug(name.replace('.html', ''))}"
        local = len(data) > BIG
        folder = (ROOT / "public" / ("tests-local" if local else "tests") / section)
        folder.mkdir(parents=True, exist_ok=True)
        idx = text.lower().rfind("</body>")
        out = text[:idx] + REPORTER + text[idx:] if idx != -1 else text + REPORTER
        head = re.search(r"<head[^>]*>", out, re.I)
        out = out[: head.end()] + SHIM + out[head.end():] if head else SHIM + out
        (folder / f"{slug(name.replace('.html', ''))}.html").write_text(out, encoding="utf-8")
        ttl = nice_title(section, name, title)
        sub = "" if section == "mock" else subtitle_of(strip_data(text), title)
        if group == "passage":
            topic = passage_topic(clean_title(title) or sub)
            ttl, sub = (topic or ttl), name
        entries.append({
            "id": sid,
            "section": section,
            "group": group,
            "title": ttl,
            "subtitle": sub,
            "description": D.describe(section, group, text, ttl),
            "source": name,
            "file": f"/{'tests-local' if local else 'tests'}/{section}/{slug(name.replace('.html', ''))}.html",
            "localOnly": local,
            "sizeMB": round(len(data) / 1048576, 1),
            "gated": bool(re.search(r"REQUIRED_PASSWORD|Enter Password", text)),
            "total": 40 if group == "full" and section != "mock" else None,
        })
    order = {"reading": 0, "listening": 1, "mock": 2}
    entries.sort(key=lambda e: (order[e["section"]], 0 if e["group"] == "full" else 1, 1 if e["title"].startswith("CDI") else 0, natural(e["title"])))
    dest = ROOT / "src" / "data" / "tests" / "embedded.json"
    dest.write_text(json.dumps(entries, ensure_ascii=False, indent=1), encoding="utf-8")
    from collections import Counter
    print(Counter((e["section"], e["group"], e["localOnly"]) for e in entries))
    print("wrote", dest, len(entries), "tests")


main()
