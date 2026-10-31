import { dayKey } from "./dates";
import { uid } from "./cn";
import { PLAN_VERSION, withPlan } from "./plan";
import { SAMPLE_ITEMS } from "./sample-data";
import { applyLearned, applyRating, newProgress } from "./srs";
import { emptyData } from "./validate";
import type { TestAttempt } from "./tests/types";
import type {
  Activity, ActivityKind, AppData, PracticeResult, Rating, Sentence, SentenceStatus, Settings, VocabItem,
} from "./types";

const MAX_ACTIVITY = 4000;

function log(d: AppData, kind: ActivityKind, extra: Partial<Activity> = {}, now = new Date()): Activity[] {
  const entry: Activity = { id: uid(), at: now.toISOString(), day: dayKey(now), kind, ...extra };
  return [...d.activity, entry].slice(-MAX_ACTIVITY);
}

export function addItems(d: AppData, items: VocabItem[], opts: { source?: string } = {}): AppData {
  if (!items.length) return d;
  const activity = opts.source
    ? log(d, "import", { count: items.length, detail: opts.source })
    : d.activity;
  return { ...d, items: [...items, ...d.items], activity };
}

export function updateItem(d: AppData, id: string, patch: Partial<VocabItem>): AppData {
  return { ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...patch, id } : i)) };
}

export function deleteItem(d: AppData, id: string): AppData {
  const { [id]: _removed, ...progress } = d.progress;
  void _removed;
  return {
    ...d,
    items: d.items.filter((i) => i.id !== id),
    progress,
    sentences: d.sentences.filter((s) => s.itemId !== id),
  };
}

export function toggleFavorite(d: AppData, id: string): AppData {
  return { ...d, items: d.items.map((i) => (i.id === id ? { ...i, favorite: !i.favorite } : i)) };
}

export function markLearned(d: AppData, id: string, now = new Date()): AppData {
  const prev = d.progress[id];
  if (prev && prev.status !== "new") return d;
  return {
    ...d,
    progress: { ...d.progress, [id]: applyLearned(prev, now) },
    activity: log(d, "learned", { itemId: id }, now),
  };
}

export function undoLearned(d: AppData, id: string): AppData {
  return { ...d, progress: { ...d.progress, [id]: newProgress() } };
}

export function setMastered(d: AppData, id: string, mastered: boolean, now = new Date()): AppData {
  const prev = d.progress[id] ?? newProgress();
  const next = mastered
    ? { ...prev, status: "mastered" as const, learnedAt: prev.learnedAt ?? now.toISOString() }
    : { ...prev, status: prev.interval >= 1 ? ("review" as const) : ("learning" as const) };
  return { ...d, progress: { ...d.progress, [id]: next } };
}

export function rateItem(d: AppData, id: string, rating: Rating, now = new Date()): AppData {
  const prev = d.progress[id];
  const firstTime = !prev || prev.status === "new";
  let activity = d.activity;
  if (firstTime) activity = log(d, "learned", { itemId: id }, now);
  activity = log({ ...d, activity }, "review", { itemId: id, rating }, now);
  return { ...d, progress: { ...d.progress, [id]: applyRating(prev, rating, now) }, activity };
}

export function logSession(d: AppData, count: number, detail: string): AppData {
  if (count <= 0) return d;
  return { ...d, activity: log(d, "session", { count, detail }) };
}

export interface SentenceDraft {
  id?: string;
  itemId: string;
  text: string;
  status: SentenceStatus;
  note?: string;
}

export function saveSentence(d: AppData, draft: SentenceDraft, now = new Date()): AppData {
  const iso = now.toISOString();
  const text = draft.text.trim();
  if (!text) return d;
  if (draft.id && d.sentences.some((s) => s.id === draft.id)) {
    return {
      ...d,
      sentences: d.sentences.map((s) =>
        s.id === draft.id
          ? {
              ...s,
              text,
              status: draft.status,
              note: draft.note ?? s.note,
              updatedAt: iso,
              // Re-saving as "needs improvement" reopens a resolved entry.
              resolved: draft.status === "needs-improvement" ? false : s.resolved,
              resolvedAt: draft.status === "needs-improvement" ? undefined : s.resolvedAt,
            }
          : s,
      ),
    };
  }
  const s: Sentence = {
    id: uid(),
    itemId: draft.itemId,
    text,
    status: draft.status,
    note: draft.note ?? "",
    createdAt: iso,
    updatedAt: iso,
    resolved: false,
  };
  return {
    ...d,
    sentences: [s, ...d.sentences],
    activity: log(d, "sentence", { itemId: draft.itemId }, now),
  };
}

export function deleteSentence(d: AppData, id: string): AppData {
  return { ...d, sentences: d.sentences.filter((s) => s.id !== id) };
}

export function setSentenceNote(d: AppData, id: string, note: string): AppData {
  return { ...d, sentences: d.sentences.map((s) => (s.id === id ? { ...s, note } : s)) };
}

export function setSentenceResolved(d: AppData, id: string, resolved: boolean, now = new Date()): AppData {
  return {
    ...d,
    sentences: d.sentences.map((s) =>
      s.id === id ? { ...s, resolved, resolvedAt: resolved ? now.toISOString() : undefined } : s,
    ),
  };
}

export function addAttempt(d: AppData, attempt: TestAttempt): AppData {
  if (d.attempts.some((a) => a.id === attempt.id)) return d;
  const detail = `${attempt.testTitle} · ${attempt.correct}/${attempt.total}`;
  return { ...d, attempts: [attempt, ...d.attempts], activity: log(d, "test", { detail, count: attempt.correct }, new Date(attempt.finishedAt)) };
}

export function deleteAttempt(d: AppData, id: string): AppData {
  return { ...d, attempts: d.attempts.filter((a) => a.id !== id) };
}

export function addPractice(d: AppData, result: Omit<PracticeResult, "id" | "at">, now = new Date()): AppData {
  const entry: PracticeResult = { id: uid(), at: now.toISOString(), ...result };
  return { ...d, practice: [entry, ...d.practice].slice(0, 150) };
}

export function addTopic(d: AppData, name: string): AppData {
  const t = name.trim();
  if (!t || d.customTopics.some((x) => x.toLowerCase() === t.toLowerCase())) return d;
  return { ...d, customTopics: [...d.customTopics, t] };
}

export function removeTopic(d: AppData, name: string): AppData {
  return { ...d, customTopics: d.customTopics.filter((t) => t !== name) };
}

export function updateSettings(d: AppData, patch: Partial<Settings>): AppData {
  return { ...d, settings: { ...d.settings, ...patch } };
}

export function loadSamples(d: AppData): AppData {
  const have = new Set(d.items.map((i) => i.id));
  const add = SAMPLE_ITEMS.filter((i) => !have.has(i.id));
  return add.length ? { ...d, items: [...d.items, ...add] } : d;
}

export function loadPlan(d: AppData): AppData {
  return withPlan(d, { dropPristine: false });
}

export function replaceAll(d: AppData, next: AppData): AppData {
  return { ...next, meta: { seeded: true, version: 1, plan: PLAN_VERSION }, settings: next.settings ?? d.settings };
}

export function resetAll(): AppData {
  return { ...emptyData(), meta: { seeded: true, version: 1, plan: PLAN_VERSION } };
}
