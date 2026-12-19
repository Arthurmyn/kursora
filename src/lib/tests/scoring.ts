import type { ReadingTest, TestAttempt } from "./types";

export function normalize(value: unknown): string {
  const aliases: Record<string, string> = { ng: "not given", "n/g": "not given", t: "true", f: "false" };
  let v = String(value ?? "").trim().toLowerCase();
  if (aliases[v]) v = aliases[v];
  return v
    .replace(/[’']/g, "")
    .replace(/[‐‑–—-]+/g, " ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isCorrect(user: string, key: string | string[]): boolean {
  const u = normalize(user);
  if (!u) return false;
  return (Array.isArray(key) ? key : [key]).some((k) => normalize(k) === u);
}

/** Academic Reading raw score to band (approximate: the real table varies slightly per test). */
const BANDS: [number, number][] = [
  [39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5],
];

export function estimateBand(correct: number): number | null {
  for (const [min, band] of BANDS) if (correct >= min) return band;
  return correct >= 1 ? 2 : 0;
}

/** General Training Reading needs more correct answers than Academic for the same band (approximate). */
const GENERAL_BANDS: [number, number][] = [
  [40, 9], [39, 8.5], [37, 8], [36, 7.5], [34, 7], [32, 6.5], [30, 6], [27, 5.5], [23, 5], [19, 4.5], [15, 4], [12, 3.5], [9, 3], [6, 2.5],
];

export function estimateGeneralReadingBand(correct: number): number {
  for (const [min, band] of GENERAL_BANDS) if (correct >= min) return band;
  return correct >= 1 ? 2 : 0;
}

/** The lowest band needed in the one remaining section to reach `target` overall, or null if 9 is not enough. */
export function neededBand(others: number[], target: number): number | null {
  for (let half = 0; half <= 18; half++) {
    const band = half / 2;
    if ((overallBand([...others, band]) ?? 0) >= target) return band;
  }
  return null;
}

const LISTENING_BANDS: [number, number][] = [
  [39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5],
];

/** Raw score out of 40 to a band. Returns null when the test is not a 40-question paper. */
export function bandFor(section: "reading" | "listening", correct: number, total: number): number | null {
  if (total !== 40) return null;
  if (section === "reading") return estimateBand(correct);
  for (const [min, band] of LISTENING_BANDS) if (correct >= min) return band;
  return correct >= 1 ? 2 : 0;
}

/** Mean of the bands given, rounded to the nearest half band (IELTS rounding: .25 up to .5, .75 up to 1). */
export function overallBand(bands: (number | null)[]): number | null {
  const b = bands.filter((x): x is number => x !== null);
  if (!b.length) return null;
  const mean = b.reduce((a, c) => a + c, 0) / b.length;
  return Math.round(mean * 2 + 1e-9) / 2;
}

export function scoreReading(test: ReadingTest, answers: Record<number, string>) {
  const review: TestAttempt["review"] = [];
  let correct = 0;
  for (let n = 1; n <= test.total; n++) {
    const key = test.answers[String(n)];
    const shown = Array.isArray(key) ? key[0] : key;
    const user = answers[n] ?? "";
    const ok = key !== undefined && isCorrect(user, key);
    if (ok) correct++;
    review.push({ n, user, key: shown ?? "", ok });
  }
  return { correct, review, band: estimateBand(correct) };
}

export function formatBand(b: number | null): string {
  return b === null ? "–" : b.toFixed(1);
}

export function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m} min ${String(s).padStart(2, "0")} s`;
}
