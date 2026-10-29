"""Builds a short factual description of a test from its own HTML.

Only text that is present in the file is used: passage titles, the "You will hear ..." lines,
the Part 1 form title, the Writing prompts and the question types named in the instructions.
"""
import html as htmllib
import re

GENERIC_TITLES = re.compile(
    r"(?i)^(enter|test result|your result|reading test|listening test|submit|full |ielts|section complete|thank you|review|"
    r"questions?\b|part \d|passage \d|reading passage|loading|candidate|welcome|start|instructions|notes|options|📋|confirm|"
    r"you should|which |what is the|the following|listening\b|reading\b|writing\b|true\b|false\b|complete\b|matching|choose|label|yes\b|no\b)"
)

TYPES = [
    ("True/False/Not Given", r"true\W+false\W+not given"),
    ("Yes/No/Not Given", r"yes\W+no\W+not given"),
    ("matching headings", r"list of headings|matching headings|choose the correct heading"),
    ("matching information", r"which (?:section|paragraph) contains|contains the following information"),
    ("matching", r"match each|matching features|list of (?:people|researchers|options|opinions)|correct person|match the"),
    ("multiple choice", r"choose the correct letter|multiple choice|choose (?:two|three|\btwo\b) letters|choose (?:TWO|THREE)"),
    ("table completion", r"complete the table"),
    ("note / form completion", r"complete the (?:notes?|form)\b"),
    ("summary completion", r"complete the summary"),
    ("sentence completion", r"complete the sentences?"),
    ("flow-chart completion", r"flow[\s-]?chart"),
    ("map / diagram labelling", r"label the (?:map|plan|diagram)|map labelling|plan labelling"),
    ("short answers", r"answer the questions? below|short[\s-]answer"),
]


def plain_lines(raw: str):
    t = re.sub(r"data:[a-z/+\-]+;base64,[A-Za-z0-9+/=]+", "DATA", raw)
    t = re.sub(r"<script[^>]*>.*?</script>", "", t, flags=re.S)
    t = re.sub(r"<style[^>]*>.*?</style>", "", t, flags=re.S)
    t = re.sub(r"<!--.*?-->", "", t, flags=re.S)
    t = re.sub(r"<[^>]+>", "\n", t)
    t = htmllib.unescape(t)
    return [re.sub(r"\s+", " ", l).strip() for l in t.split("\n") if l.strip()]


def flat(raw: str) -> str:
    """Text including what scripts build at run time (JS string contents with tags removed)."""
    t = re.sub(r"data:[a-z/+\-]+;base64,[A-Za-z0-9+/=]+", "DATA", raw)
    t = t.replace("\\n", " ").replace('\\"', '"').replace("\\'", "'")
    t = re.sub(r"<[^>]+>", " ", t)
    return re.sub(r"\s+", " ", htmllib.unescape(t))


def question_types(raw: str, limit=6):
    f = flat(raw).lower()
    found = [(len(re.findall(p, f, re.I)), n) for n, p in TYPES]
    found = [(c, n) for c, n in found if c]
    found.sort(key=lambda x: -x[0])
    names = [n for _, n in found][:limit]
    return names


def sentence(s: str) -> str:
    s = s.strip()
    return s if s.endswith((".", "?", "!", "…")) else s + "."


def clip(s: str, n: int) -> str:
    s = s.strip().rstrip(".")
    if len(s) <= n:
        return s
    cut = s[:n].rsplit(" ", 1)[0]
    return cut.rstrip(",;: ") + "…"


def passage_titles(raw: str):
    subs = [htmllib.unescape(x) for x in re.findall(r'"sub"\s*:\s*"([^"]+)"', raw)]
    subs = [x for x in subs if not GENERIC_TITLES.match(x)]
    if len(subs) >= 2:
        return subs[:3]
    titles = [t for t in re.findall(r'"title"\s*:\s*"([^"]{5,110})"', raw) if not re.match(r"(?i)^(reading )?passage \d", t) and not GENERIC_TITLES.match(t)]
    if len(titles) >= 2:
        return [htmllib.unescape(t) for t in titles[:3]]
    heads = [htmllib.unescape(t).strip() for t in re.findall(r"<h[12][^>]*>([^<]{5,110})</h[12]>", raw)]
    heads = [h for h in heads if not GENERIC_TITLES.match(h) and "©" not in h and "@" not in h]
    return heads[:3]


def hear_lines(raw: str):
    f = flat(raw)
    out = []
    for m in re.finditer(r"You will hear ([^.]{25,200})\.", f):
        s = re.sub(r"\s*\(\d{1,2}:\d{2}\)", "", m.group(1)).strip()
        low = s.lower()
        if low.startswith("a number of different recordings") or "audio only once" in low or "pause" in low or s in out:
            continue
        out.append(s)
    return out[:4]


def part1_title(lines):
    for i, l in enumerate(lines):
        if re.fullmatch(r"(?i)for each answer\.?", l) and i + 1 < len(lines):
            n = lines[i + 1]
            if 3 <= len(n) <= 80 and not re.match(r"(?i)^(example|\d|questions?|name|customer|write)", n):
                return n
    return ""


def writing_prompts(raw: str):
    f = raw.replace("\\n", " ").replace('\\"', '"')
    out = {}
    for t in (1, 2):
        m = re.search(r"WRITING TASK %d</div>(.{0,1500})" % t, f, re.S)
        if not m:
            continue
        chunk = m.group(1)
        texts = [htmllib.unescape(re.sub(r"<[^>]+>", " ", x)) for x in re.findall(r'<(?:div class="task-text"|p)[^>]*>(.*?)</(?:div|p)>', chunk, re.S)]
        texts = [re.sub(r"\s+", " ", x).strip() for x in texts]
        texts = [x for x in texts if x and not re.match(r"(?i)^(you should spend|write at least|give reasons|summar|discuss both|to what extent|what are|do you agree)", x)]
        if not texts:
            texts = [re.sub(r"\s+", " ", htmllib.unescape(re.sub(r"<[^>]+>", " ", x))).strip() for x in re.findall(r"<b>(.*?)</b>", chunk, re.S)]
            texts = [x for x in texts if len(x) > 30 and not re.match(r"(?i)^(you should|write at least|summar|give reasons)", x)]
        if texts:
            out[t] = texts[0]
    return out


def total_questions(raw: str):
    f = flat(raw)
    nums = [int(b) for _, b in re.findall(r"Questions? (\d+)\s*[–\-—]\s*(\d+)", f)]
    return max(nums) if nums else None


def describe(section: str, group: str, raw: str, title: str = "") -> str:
    types = question_types(raw)
    tt = ", ".join(types)
    if section == "reading":
        n = total_questions(raw)
        if group == "passage":
            head = f"One passage: “{clip(title, 80)}”" + (f", {n} questions" if n and n < 20 else "")
            return sentence(head) + (f" Questions: {tt}." if tt else "")
        titles = passage_titles(raw)
        head = f"Three passages: {' · '.join(clip(t, 60) for t in titles)}" if len(titles) >= 2 else "Three passages, 40 questions"
        return sentence(head) + (f" Questions: {tt}." if tt else "")
    if section == "listening":
        lines = plain_lines(raw)
        hears = hear_lines(raw)
        dur = re.search(r"(\d{1,2}:\d{2}) audio", flat(raw))
        parts = []
        if hears:
            parts.append("Recordings: " + "; ".join(f"{i + 1}) {clip(h[0].upper() + h[1:], 80)}" for i, h in enumerate(hears)) + ".")
        else:
            p1 = part1_title(lines)
            if p1:
                parts.append(f"Part 1: {clip(p1, 70)}.")
            elif dur:
                parts.append(f"Full listening test with {dur.group(1)} of audio.")
            else:
                parts.append("Full listening test, four parts and 40 questions.")
        if tt:
            parts.append(f"Questions: {tt}.")
        return " ".join(parts)
    if section == "mock":
        bits = []
        hears = hear_lines(raw)
        if hears:
            more = f" (+{len(hears) - 2} more)" if len(hears) > 2 else ""
            bits.append("Listening: " + "; ".join(clip(h[0].upper() + h[1:], 55) for h in hears[:2]) + more)
        else:
            bits.append("Listening, 4 parts")
        titles = passage_titles(raw)
        bits.append("Reading: " + " · ".join(clip(t, 40) for t in titles[:3]) if len(titles) >= 2 else "Reading, 3 passages")
        w = writing_prompts(raw)
        if 1 in w:
            bits.append("Writing Task 1: " + clip(w[1], 80))
        if 2 in w:
            bits.append("Task 2: " + clip(w[2], 80))
        return " ".join(sentence(b) if not b.endswith("…") else b for b in bits)
    return ""
