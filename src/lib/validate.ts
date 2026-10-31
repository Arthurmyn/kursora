import { BUILT_IN_TOPICS, LEVELS, SRS, TYPES } from "./constants";
import { dayKey } from "./dates";
import { newProgress } from "./srs";
import type { TestAttempt } from "./tests/types";
import type {
  Activity, AppData, Level, Meta, Origin, PracticeResult, Profile, Progress, Sentence, Settings, SkillKey, Status, VocabItem, VocabType,
} from "./types";

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
const num = (v: unknown, fallback = 0) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
const strList = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "").map((x) => x.trim()) : [];
const isIso = (v: unknown): v is string => typeof v === "string" && !Number.isNaN(Date.parse(v));

const ORIGINS: Origin[] = ["sample", "manual", "pdf", "csv", "plan"];
const STATUSES: Status[] = ["new", "learning", "review", "mastered"];

export const defaultSettings: Settings = {
  theme: "system",
  dailyNewGoal: 10,
  dailyReviewGoal: 20,
  direction: "en-ru",
  showTranslation: true,
};

export function emptyData(): AppData {
  return {
    items: [],
    progress: {},
    sentences: [],
    activity: [],
    customTopics: [],
    attempts: [],
    practice: [],
    settings: defaultSettings,
    meta: { seeded: false, version: 1 },
  };
}

export function sanitizeItem(raw: unknown): VocabItem | null {
  if (!isObj(raw)) return null;
  const term = str(raw.term).trim();
  const translation = str(raw.translation).trim();
  if (!term || !str(raw.id)) return null;
  const level = LEVELS.includes(raw.level as Level) ? (raw.level as Level) : "";
  const type = TYPES.some((t) => t.value === raw.type) ? (raw.type as VocabType) : "word";
  const page = num(raw.sourcePage, 0);
  return {
    id: str(raw.id),
    term,
    translation,
    ipa: str(raw.ipa),
    pos: str(raw.pos),
    level,
    topic: str(raw.topic).trim() || "General",
    type,
    definition: str(raw.definition),
    example: str(raw.example),
    exampleTranslation: str(raw.exampleTranslation),
    collocations: strList(raw.collocations),
    synonyms: strList(raw.synonyms),
    antonyms: strList(raw.antonyms),
    notes: str(raw.notes),
    source: str(raw.source),
    sourcePage: page > 0 ? page : undefined,
    core: raw.core === true ? true : undefined,
    day: Number.isInteger(raw.day) && (raw.day as number) > 0 && (raw.day as number) < 100 ? (raw.day as number) : undefined,
    origin: ORIGINS.includes(raw.origin as Origin) ? (raw.origin as Origin) : "manual",
    favorite: raw.favorite === true,
    createdAt: isIso(raw.createdAt) ? raw.createdAt : new Date().toISOString(),
  };
}

export function sanitizeItems(raw: unknown): VocabItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: VocabItem[] = [];
  for (const r of raw) {
    const item = sanitizeItem(r);
    if (item && !seen.has(item.id)) {
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

export function sanitizeProgress(raw: unknown): Record<string, Progress> {
  if (!isObj(raw)) return {};
  const out: Record<string, Progress> = {};
  for (const [id, v] of Object.entries(raw)) {
    if (!isObj(v)) continue;
    const base = newProgress();
    out[id] = {
      status: STATUSES.includes(v.status as Status) ? (v.status as Status) : "new",
      learnedAt: isIso(v.learnedAt) ? v.learnedAt : undefined,
      lastReviewed: isIso(v.lastReviewed) ? v.lastReviewed : undefined,
      nextReview: isIso(v.nextReview) ? v.nextReview : undefined,
      successes: Math.max(0, num(v.successes)),
      failures: Math.max(0, num(v.failures)),
      streakFails: Math.max(0, num(v.streakFails)),
      step: Number.isInteger(v.step) && (v.step as number) > 0 ? Math.min(v.step as number, SRS.stepHours.length) : undefined,
      interval: Math.max(0, num(v.interval)),
      ease: Math.max(SRS.minEase, num(v.ease, base.ease)),
    };
  }
  return out;
}

export function sanitizeSentences(raw: unknown): Sentence[] {
  if (!Array.isArray(raw)) return [];
  const out: Sentence[] = [];
  for (const v of raw) {
    if (!isObj(v) || !str(v.id) || !str(v.itemId) || !str(v.text).trim()) continue;
    const created = isIso(v.createdAt) ? v.createdAt : new Date().toISOString();
    out.push({
      id: str(v.id),
      itemId: str(v.itemId),
      text: str(v.text),
      status: v.status === "needs-improvement" ? "needs-improvement" : "confident",
      note: str(v.note),
      createdAt: created,
      updatedAt: isIso(v.updatedAt) ? v.updatedAt : created,
      resolved: v.resolved === true,
      resolvedAt: isIso(v.resolvedAt) ? v.resolvedAt : undefined,
    });
  }
  return out;
}

const KINDS = ["learned", "review", "sentence", "session", "import", "test"];

export function sanitizeActivity(raw: unknown): Activity[] {
  if (!Array.isArray(raw)) return [];
  const out: Activity[] = [];
  for (const v of raw) {
    if (!isObj(v) || !str(v.id) || !isIso(v.at) || !KINDS.includes(str(v.kind))) continue;
    out.push({
      id: str(v.id),
      at: v.at,
      day: typeof v.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.day) ? v.day : dayKey(v.at),
      kind: v.kind as Activity["kind"],
      itemId: typeof v.itemId === "string" ? v.itemId : undefined,
      rating: v.rating === "again" || v.rating === "hard" || v.rating === "easy" ? v.rating : undefined,
      count: typeof v.count === "number" ? v.count : undefined,
      detail: typeof v.detail === "string" ? v.detail : undefined,
    });
  }
  return out;
}

const SECTIONS = ["listening", "reading", "writing", "speaking", "mock"];

function scorePart(raw: unknown) {
  if (!isObj(raw)) return null;
  return { correct: Math.max(0, Math.round(num(raw.correct))), total: Math.max(0, Math.round(num(raw.total))), band: typeof raw.band === "number" && Number.isFinite(raw.band) ? raw.band : null };
}

export function sanitizeAttempts(raw: unknown): TestAttempt[] {
  if (!Array.isArray(raw)) return [];
  const out: TestAttempt[] = [];
  for (const v of raw) {
    if (!isObj(v) || !str(v.id) || !str(v.testId) || !isIso(v.startedAt) || !isIso(v.finishedAt)) continue;
    const review = Array.isArray(v.review)
      ? v.review.filter(isObj).map((r) => ({ n: num(r.n), user: str(r.user), key: str(r.key), ok: r.ok === true }))
      : [];
    out.push({
      id: str(v.id),
      section: SECTIONS.includes(str(v.section)) ? (v.section as TestAttempt["section"]) : "reading",
      testId: str(v.testId),
      testTitle: str(v.testTitle, "Test"),
      startedAt: v.startedAt,
      finishedAt: v.finishedAt,
      durationSec: Math.max(0, Math.round(num(v.durationSec))),
      limitSec: Math.max(0, Math.round(num(v.limitSec))),
      status: v.status === "timed-out" ? "timed-out" : "completed",
      correct: Math.max(0, Math.round(num(v.correct))),
      total: Math.max(0, Math.round(num(v.total))),
      band: typeof v.band === "number" && Number.isFinite(v.band) ? v.band : null,
      review,
      kind: v.kind === "embedded" ? "embedded" : "native",
      note: str(v.note) || undefined,
      essays: Array.isArray(v.essays)
        ? v.essays.filter(isObj).map((e) => ({ task: e.task === 2 ? (2 as const) : (1 as const), words: Math.max(0, Math.round(num(e.words))), text: str(e.text) }))
        : undefined,
      mock: isObj(v.mock)
        ? { listening: scorePart(v.mock.listening), reading: scorePart(v.mock.reading), writingBand: typeof v.mock.writingBand === "number" ? v.mock.writingBand : null }
        : undefined,
    });
  }
  return out;
}

export function sanitizeTopics(raw: unknown): string[] {
  const builtIn = BUILT_IN_TOPICS.map((t) => t.toLowerCase());
  const seen = new Set<string>();
  return strList(raw).filter((t) => {
    const k = t.toLowerCase();
    if (seen.has(k) || builtIn.includes(k)) return false;
    seen.add(k);
    return true;
  });
}

const SKILLS: SkillKey[] = ["listening", "reading", "writing", "speaking"];
const band = (v: unknown): number | undefined => {
  const n = typeof v === "number" ? v : NaN;
  return Number.isFinite(n) && n >= 0 && n <= 9 ? Math.round(n * 2) / 2 : undefined;
};

export function sanitizeProfile(raw: unknown): Profile | undefined {
  if (!isObj(raw)) return undefined;
  const targets: Profile["targets"] = {};
  const manual: Profile["manual"] = {};
  for (const k of SKILLS) {
    const t = isObj(raw.targets) ? band(raw.targets[k]) : undefined;
    if (t !== undefined) targets[k] = t;
    const m = isObj(raw.manual) && isObj(raw.manual[k]) ? raw.manual[k] : null;
    const mb = m ? band(m.band) : undefined;
    if (m && mb !== undefined && isIso(m.at)) manual[k] = { band: mb, at: m.at };
  }
  const lv = isObj(raw.level) ? raw.level : null;
  const lb = lv ? band(lv.band) : undefined;
  return {
    name: str(raw.name).slice(0, 60),
    examType: raw.examType === "general" ? "general" : "academic",
    examDate: /^\d{4}-\d{2}-\d{2}$/.test(str(raw.examDate)) ? str(raw.examDate) : "",
    reason: str(raw.reason).slice(0, 200),
    target: band(raw.target) ?? 7,
    targets,
    manual,
    level: lv && lb !== undefined && isIso(lv.at)
      ? { at: lv.at, band: lb, cefr: str(lv.cefr), correct: Math.max(0, Math.round(num(lv.correct))), total: Math.max(0, Math.round(num(lv.total))) }
      : undefined,
  };
}

export function sanitizePractice(raw: unknown): PracticeResult[] {
  if (!Array.isArray(raw)) return [];
  const out: PracticeResult[] = [];
  for (const v of raw) {
    if (!isObj(v) || !str(v.id) || !isIso(v.at) || !Array.isArray(v.items)) continue;
    out.push({
      id: str(v.id),
      at: v.at,
      kind: v.kind === "level" ? "level" : "drill",
      correct: Math.max(0, Math.round(num(v.correct))),
      total: Math.max(0, Math.round(num(v.total))),
      items: v.items.filter(isObj).slice(0, 60).map((i) => ({ tag: str(i.tag), prompt: str(i.prompt).slice(0, 400), user: str(i.user).slice(0, 200), key: str(i.key).slice(0, 200), ok: i.ok === true })),
    });
  }
  return out.sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 150);
}

export function sanitizeSettings(raw: unknown): Settings {
  const d = defaultSettings;
  if (!isObj(raw)) return d;
  const goal = (v: unknown, fb: number) => Math.min(500, Math.max(0, Math.round(num(v, fb))));
  return {
    theme: raw.theme === "light" || raw.theme === "dark" ? raw.theme : "system",
    dailyNewGoal: goal(raw.dailyNewGoal, d.dailyNewGoal),
    dailyReviewGoal: goal(raw.dailyReviewGoal, d.dailyReviewGoal),
    direction: raw.direction === "ru-en" ? "ru-en" : "en-ru",
    showTranslation: raw.showTranslation !== false,
    profile: sanitizeProfile(raw.profile),
  };
}

export function sanitizeMeta(raw: unknown): Meta {
  if (!isObj(raw)) return { seeded: false, version: 1 };
  const plan = num(raw.plan, 0);
  return { seeded: raw.seeded === true, version: 1, plan: plan > 0 ? plan : undefined };
}
