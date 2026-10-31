/**
 * Listening drills for the details IELTS Section 1 asks for: spelled names, numbers, phone numbers,
 * prices, dates, times and postcodes. Everything is generated locally and read aloud by the browser.
 */
export type DrillKind = "spelling" | "numbers" | "phone" | "prices" | "dates" | "times" | "postcodes";

export const DRILL_KINDS: { value: DrillKind; label: string; hint: string }[] = [
  { value: "spelling", label: "Spelling names", hint: "Type the name that is spelled out." },
  { value: "numbers", label: "Numbers", hint: "Type the number (digits)." },
  { value: "phone", label: "Phone numbers", hint: "Type the phone number (digits)." },
  { value: "prices", label: "Prices", hint: "Type the price, for example £12.50 or 75p." },
  { value: "dates", label: "Dates", hint: "Type the date, for example 3 March." },
  { value: "times", label: "Times", hint: "Type the time, for example 4:15." },
  { value: "postcodes", label: "Postcodes", hint: "Type the postcode." },
];

export interface Drill {
  kind: DrillKind;
  /** What the voice says, as text (shown after checking). */
  speech: string;
  /** The same thing split into pieces that are spoken one by one. Defaults to [speech]. */
  parts?: string[];
  /** Pause between the parts in ms, at normal speed. */
  gap?: number;
  /** Canonical answer shown after checking. */
  answer: string;
}

const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
const int = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

const NAMES = [
  "Thompson", "Hargreaves", "Mackenzie", "Featherstone", "Wojcik", "Papadopoulos", "Nguyen", "Cavendish", "Whitcombe",
  "Abernathy", "Kowalski", "Fitzgerald", "Llewellyn", "Beauchamp", "Yamamoto", "Ostrowski", "Pemberton", "Sutcliffe",
  "Zimmerman", "Gallagher", "Hutchinson", "Brzezinski", "Montgomery", "Ravenscroft", "Delacroix", "Wainwright", "Eriksson",
  "Chowdhury", "Fernandez", "Mulholland", "Strathmore", "Quinlan", "Vasilescu", "Bellamy", "Kirkpatrick", "Szymanski",
  "Oyelaran", "Tavakoli", "Winterbottom", "Haddad",
];
const STREETS = [
  "Wolverton Gardens", "Kingsbridge Road", "Alderley Close", "Thornhill Crescent", "Marchmont Street", "Elmhurst Avenue",
  "Gloucester Terrace", "Harcourt Lane", "Penrhyn Way", "Whitechapel Mews", "Oakhampton Road", "Brunswick Square",
];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const ORDINALS = [
  "", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth",
  "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth", "twentieth",
  "twenty-first", "twenty-second", "twenty-third", "twenty-fourth", "twenty-fifth", "twenty-sixth", "twenty-seventh",
  "twenty-eighth", "twenty-ninth", "thirtieth", "thirty-first",
];
const DIGIT_WORDS = ["oh", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Letter names as words, so the voice never reads "A" as the article or "I" as a pronoun. */
const LETTER_SAY: Record<string, string> = {
  A: "ay", B: "bee", C: "see", D: "dee", E: "ee", F: "ef", G: "jee", H: "aitch", I: "eye", J: "jay", K: "kay", L: "el", M: "em",
  N: "en", O: "oh", P: "pee", Q: "queue", R: "ar", S: "ess", T: "tee", U: "you", V: "vee", W: "double you", X: "ex", Y: "why", Z: "zed",
};

/** "Mackenzie" -> ["M", "A", "C", "K", "E", "N", "Z", "I", "E"]; repeated letters become "double L". */
function letterUnits(word: string): { label: string; say: string }[] {
  const chars = word.replace(/[^a-z0-9]/gi, "").toUpperCase().split("");
  const out: { label: string; say: string }[] = [];
  const name = (c: string) => (/\d/.test(c) ? DIGIT_WORDS[Number(c)] : LETTER_SAY[c]);
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] === chars[i + 1] && /[A-Z]/.test(chars[i])) {
      out.push({ label: `double ${chars[i]}`, say: `double ${name(chars[i])}` });
      i++;
    } else out.push({ label: chars[i], say: name(chars[i]) });
  }
  return out;
}

/** "Mackenzie" -> "M, A, C, K, E, N, Z, I, E"; repeated letters become "double L". */
export function spellOut(word: string): string {
  return letterUnits(word).map((u) => u.label).join(", ");
}

/** The spoken pieces of a spelled word, one per letter. */
const spellParts = (word: string) => letterUnits(word).map((u) => u.say);

/** "07755" -> ["oh", "seven", "double five"], with "double" and "triple" like a native speaker. */
function digitUnits(digits: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < digits.length; i++) {
    const d = digits[i];
    if (!/\d/.test(d)) continue;
    const word = DIGIT_WORDS[Number(d)];
    if (digits[i + 1] === d && digits[i + 2] === d) {
      out.push(`triple ${word}`);
      i += 2;
    } else if (digits[i + 1] === d) {
      out.push(`double ${word}`);
      i += 1;
    } else out.push(word);
  }
  return out;
}

export function sayDigits(digits: string): string {
  return digitUnits(digits).join(", ");
}

/** Groups of three or four spoken digits, the way numbers are read out in the recording. */
function digitGroups(digits: string): string[] {
  const units = digitUnits(digits);
  const size = units.length > 8 ? 4 : 3;
  const groups: string[] = [];
  for (let i = 0; i < units.length; i += size) groups.push(units.slice(i, i + size).join(", "));
  return groups;
}

function spelling(): Drill {
  const street = Math.random() < 0.25;
  const word = street ? pick(STREETS).split(" ")[0] : pick(NAMES);
  const lead = street ? "The street is spelt" : pick(["The surname is spelt", "It's spelt", "Let me spell that for you"]);
  return { kind: "spelling", speech: `${lead}: ${spellOut(word)}.`, parts: [lead, ...spellParts(word)], gap: 750, answer: word };
}

function numbers(): Drill {
  const t = Math.random();
  if (t < 0.45) {
    const n = int(100, 99999);
    return { kind: "numbers", speech: n.toLocaleString("en-GB"), answer: String(n) };
  }
  if (t < 0.7) {
    const n = int(3, 98);
    return { kind: "numbers", speech: `${n} percent`, answer: `${n}%` };
  }
  if (t < 0.9) {
    const n = (int(11, 999) / 10).toFixed(1);
    return { kind: "numbers", speech: n.replace(".", " point "), answer: n };
  }
  const n = int(1, 20) * 10 + pick([0, 0, 5, 15]);
  return { kind: "numbers", speech: `${n} people`, answer: String(n) };
}

function phone(): Drill {
  const mobile = Math.random() < 0.6;
  let digits = mobile ? "07" : pick(["020", "0161", "0113", "0121"]);
  const need = mobile ? 9 : 11 - digits.length;
  for (let i = 0; i < need; i++) digits += int(0, 9);
  // Make a double digit likely, so "double seven" gets practised.
  if (Math.random() < 0.7) {
    const at = int(digits.length - 6, digits.length - 2);
    digits = digits.slice(0, at) + digits[at] + digits[at] + digits.slice(at + 2);
  }
  return { kind: "phone", speech: sayDigits(digits), parts: digitGroups(digits), gap: 800, answer: digits };
}

function prices(): Drill {
  const t = Math.random();
  if (t < 0.25) {
    const p = int(5, 95);
    return { kind: "prices", speech: `${p} pence`, answer: `${p}p` };
  }
  const pounds = int(2, 450);
  if (t < 0.55) return { kind: "prices", speech: `${pounds} pounds`, answer: `£${pounds}` };
  const pence = pick([5, 10, 15, 20, 25, 30, 40, 45, 50, 60, 75, 80, 95, 99]);
  return { kind: "prices", speech: `${pounds} pounds ${pence}`, answer: `£${pounds}.${String(pence).padStart(2, "0")}` };
}

function dates(): Drill {
  const m = int(0, 11);
  const d = int(1, DAYS_IN_MONTH[m]);
  const withYear = Math.random() < 0.3;
  const year = int(2024, 2031);
  const base = Math.random() < 0.5 ? `the ${ORDINALS[d]} of ${MONTHS[m]}` : `${MONTHS[m]} the ${ORDINALS[d]}`;
  return {
    kind: "dates",
    speech: withYear ? `${base}, ${year}` : base,
    answer: `${d} ${MONTHS[m]}${withYear ? ` ${year}` : ""}`,
  };
}

function times(): Drill {
  const h = int(1, 12);
  const m = pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
  const next = h === 12 ? 1 : h + 1;
  let speech: string;
  if (m === 0) speech = `${h} o'clock`;
  else if (m === 15) speech = `quarter past ${h}`;
  else if (m === 30) speech = `half past ${h}`;
  else if (m === 45) speech = `quarter to ${next}`;
  else if (m < 30) speech = `${m} past ${h}`;
  else speech = `${60 - m} to ${next}`;
  if (Math.random() < 0.3) speech += pick([" in the morning", " in the afternoon", " in the evening"]);
  return { kind: "times", speech, answer: `${h}:${String(m).padStart(2, "0")}` };
}

function postcodes(): Drill {
  const area = pick(["M", "SW", "EH", "LS", "B", "CF", "G", "NW", "BS", "OX", "CB", "NE", "WC", "SE", "L"]);
  const unit = "ABDEFGHJLNPQRSTUWXYZ";
  const code = `${area}${int(1, 20)} ${int(1, 9)}${pick([...unit])}${pick([...unit])}`;
  const [outward, inward] = code.split(" ");
  // Read in written order: area letters, district number, then the inward code.
  const speech = `${spellOut(outward.replace(/\d+/, ""))}, ${sayDigits(outward.replace(/\D+/, ""))}, ${sayDigits(inward[0])}, ${spellOut(inward.slice(1))}`;
  const parts = [...spellParts(outward.replace(/\d+/, "")), ...digitUnits(outward.replace(/\D+/, "")), ...digitUnits(inward[0]), ...spellParts(inward.slice(1))];
  return { kind: "postcodes", speech, parts, gap: 700, answer: code };
}

const MAKERS: Record<DrillKind, () => Drill> = { spelling, numbers, phone, prices, dates, times, postcodes };

export function makeDrills(kinds: DrillKind[], count: number): Drill[] {
  const list: Drill[] = [];
  for (let i = 0; i < count; i++) list.push(MAKERS[kinds[i % kinds.length]]());
  // Shuffle so mixed sessions are not a fixed rotation.
  for (let i = list.length - 1; i > 0; i--) {
    const j = int(0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// ---- checking ----

const alnum = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

function money(s: string): number {
  const t = s.toLowerCase().replace(/[,\s]/g, "");
  const n = parseFloat(t.replace(/[£$p%]/g, ""));
  if (Number.isNaN(n)) return NaN;
  return /p$/.test(t) && !t.includes("£") ? n / 100 : n;
}

function parseDate(s: string): { day: number; month: number; year?: number } | null {
  const t = s.toLowerCase();
  const month = MONTHS.findIndex((m) => new RegExp(`\\b${m.slice(0, 3).toLowerCase()}[a-z]*\\b`).test(t));
  if (month < 0) return null;
  const nums = [...t.matchAll(/\d+/g)].map((m) => m[0]);
  const year = nums.find((n) => n.length === 4);
  const day = nums.find((n) => n.length <= 2);
  if (!day) return null;
  return { day: Number(day), month, year: year ? Number(year) : undefined };
}

function parseTime(s: string): { h: number; m: number } | null {
  const t = s.toLowerCase().trim();
  const compact = t.match(/^(\d{1,2})(\d{2})\s*(am|pm)?$/);
  if (compact) return { h: Number(compact[1]) % 12, m: Number(compact[2]) };
  const mt = t.match(/^(\d{1,2})(?:\s*[:.h ]\s*(\d{2}))?\s*(am|pm)?$/);
  return mt ? { h: Number(mt[1]) % 12, m: Number(mt[2] ?? 0) } : null;
}

export function checkDrill(d: Drill, input: string): boolean {
  const text = input.trim();
  if (!text) return false;
  switch (d.kind) {
    case "spelling":
    case "postcodes":
      return alnum(text) === alnum(d.answer);
    case "phone":
      return text.replace(/\D/g, "") === d.answer;
    case "numbers":
    case "prices":
      return Math.abs(money(text) - money(d.answer)) < 1e-9;
    case "dates": {
      const a = parseDate(d.answer)!;
      const b = parseDate(text);
      return !!b && a.day === b.day && a.month === b.month && (a.year === undefined || a.year === b.year);
    }
    case "times": {
      const a = parseTime(d.answer)!;
      const b = parseTime(text);
      return !!b && a.h === b.h && a.m === b.m;
    }
  }
}
