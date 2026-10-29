import { clearAllKeys, backupInvalid, KEYS, readKey, writeKey, type StorageKey } from "./storage";
import { PLAN_ITEMS, PLAN_VERSION, withPlan } from "./plan";
import {
  emptyData, sanitizeActivity, sanitizeAttempts, sanitizeItems, sanitizeMeta, sanitizeProgress,
  sanitizeSentences, sanitizeSettings, sanitizeTopics,
} from "./validate";
import type { AppData } from "./types";

/**
 * A tiny external store backed by localStorage. UI reads it through
 * useSyncExternalStore (see hooks/use-app.ts); all mutations are pure
 * functions in actions.ts passed to update().
 */
export type Snapshot = AppData & { ready: boolean; storageError: string | null };

const SLICES: Record<StorageKey, keyof AppData> = {
  items: "items",
  progress: "progress",
  sentences: "sentences",
  activity: "activity",
  topics: "customTopics",
  attempts: "attempts",
  settings: "settings",
  meta: "meta",
};

const SERVER: Snapshot = { ...emptyData(), ready: false, storageError: null };
let snapshot: Snapshot = SERVER;
let loaded = false;
const listeners = new Set<() => void>();
let listening = false;

function load(): Snapshot {
  let error: string | null = null;
  const read = (key: StorageKey) => {
    const r = readKey(key);
    if (r.status === "invalid") {
      backupInvalid(key, r.raw);
      error = "Some stored data could not be read. A backup copy was kept and the affected section was reset.";
    }
    return r;
  };
  const items = read("items");
  const progress = read("progress");
  const sentences = read("sentences");
  const activity = read("activity");
  const topics = read("topics");
  const attempts = read("attempts");
  const settings = read("settings");
  const metaRead = read("meta");

  const val = (r: ReturnType<typeof readKey>) => (r.status === "ok" ? r.value : undefined);
  const meta = sanitizeMeta(val(metaRead));
  const data: AppData = {
    items: sanitizeItems(val(items)),
    progress: sanitizeProgress(val(progress)),
    sentences: sanitizeSentences(val(sentences)),
    activity: sanitizeActivity(val(activity)),
    customTopics: sanitizeTopics(val(topics)),
    attempts: sanitizeAttempts(val(attempts)),
    settings: sanitizeSettings(val(settings)),
    meta,
  };

  // Seed once, and only when there is no stored library at all.
  if (!meta.seeded && items.status === "missing") {
    data.items = PLAN_ITEMS;
    data.meta = { seeded: true, version: 1, plan: PLAN_VERSION };
    writeKey("items", data.items);
    writeKey("meta", data.meta);
  } else if (!meta.seeded) {
    data.meta = { seeded: true, version: 1, plan: PLAN_VERSION };
    writeKey("meta", data.meta);
  } else if ((meta.plan ?? 0) < PLAN_VERSION) {
    // Existing browser from before the study plan: add the plan once.
    const next = withPlan(data, { dropPristineSamples: true });
    data.items = next.items;
    data.meta = next.meta;
    writeKey("items", data.items);
    writeKey("meta", data.meta);
  }
  return { ...data, ready: true, storageError: error };
}

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  snapshot = load();
}

function emit() {
  listeners.forEach((l) => l());
}

export function getSnapshot(): Snapshot {
  ensureLoaded();
  return snapshot;
}

export function getServerSnapshot(): Snapshot {
  return SERVER;
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!listening && typeof window !== "undefined") {
    listening = true;
    // Another tab changed the data: re-read it.
    window.addEventListener("storage", (e) => {
      if (e.key && !e.key.startsWith("lexis:")) return;
      loaded = false;
      ensureLoaded();
      emit();
    });
  }
  return () => {
    listeners.delete(listener);
  };
}

export function update(fn: (d: AppData) => AppData) {
  ensureLoaded();
  const prev = snapshot;
  const next = fn(prev);
  if (next === prev) return;
  let error = prev.storageError;
  for (const key of KEYS) {
    const slice = SLICES[key];
    if (prev[slice] !== next[slice]) {
      const e = writeKey(key, next[slice]);
      if (e) error = e;
    }
  }
  snapshot = { ...next, ready: true, storageError: error };
  emit();
}

/** Wipe storage, then store the given data (used by reset and JSON import). */
export function resetStorage(next: AppData) {
  ensureLoaded();
  clearAllKeys();
  let error: string | null = null;
  for (const key of KEYS) {
    const e = writeKey(key, next[SLICES[key]]);
    if (e) error = e;
  }
  snapshot = { ...next, ready: true, storageError: error };
  emit();
}
