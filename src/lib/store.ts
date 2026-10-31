import { clearAllKeys, backupInvalid, KEYS, readKey, writeKey, type StorageKey } from "./storage";
import { PLAN_ITEMS, PLAN_VERSION, withPlan } from "./plan";
import {
  emptyData, sanitizeActivity, sanitizeAttempts, sanitizeItems, sanitizeMeta, sanitizeProgress,
  sanitizePractice, sanitizeSentences, sanitizeSettings, sanitizeTopics,
} from "./validate";
import type { AppData } from "./types";

/** The slices that are backed up to the cloud (everything except the local "meta" flags). */
export const SYNC_KEYS = ["items", "progress", "sentences", "activity", "topics", "attempts", "practice", "settings"] as const;
export type SyncKey = (typeof SYNC_KEYS)[number];

/**
 * Bookkeeping for cloud sync, kept per slice: when it last changed on this device, the cloud
 * version it was last in step with, and slices that must overwrite the cloud copy (import).
 */
export interface SyncMeta {
  userId: string | null;
  modified: Partial<Record<SyncKey, string>>;
  pushed: Partial<Record<SyncKey, string>>;
  force: SyncKey[];
}
const SYNC_STORAGE = "lexis:sync";
const emptySync = (): SyncMeta => ({ userId: null, modified: {}, pushed: {}, force: [] });
let syncMeta: SyncMeta | null = null;
let applyingRemote = false;

export function getSyncMeta(): SyncMeta {
  if (syncMeta) return syncMeta;
  try {
    const raw = window.localStorage.getItem(SYNC_STORAGE);
    const p = raw ? (JSON.parse(raw) as Partial<SyncMeta>) : {};
    syncMeta = { userId: p.userId ?? null, modified: p.modified ?? {}, pushed: p.pushed ?? {}, force: p.force ?? [] };
  } catch {
    syncMeta = emptySync();
  }
  return syncMeta;
}

export function saveSyncMeta(m: SyncMeta) {
  syncMeta = m;
  try {
    window.localStorage.setItem(SYNC_STORAGE, JSON.stringify(m));
  } catch {
    /* sync bookkeeping is best effort */
  }
}

export function isApplyingRemote() {
  return applyingRemote;
}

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
  practice: "practice",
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
  const practice = read("practice");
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
    practice: sanitizePractice(val(practice)),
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
    const next = withPlan(data, { dropPristine: true });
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
  const meta = getSyncMeta();
  const stamp = new Date().toISOString();
  let touched = false;
  for (const key of KEYS) {
    const slice = SLICES[key];
    if (prev[slice] !== next[slice]) {
      const e = writeKey(key, next[slice]);
      if (e) error = e;
      if ((SYNC_KEYS as readonly string[]).includes(key)) {
        meta.modified[key as SyncKey] = stamp;
        touched = true;
      }
    }
  }
  if (touched) saveSyncMeta(meta);
  snapshot = { ...next, ready: true, storageError: error };
  emit();
}

/**
 * Wipe storage, then store the given data (reset and JSON import).
 * With force, the data also overwrites the cloud copy on the next sync (an explicit import);
 * without it, sync bookkeeping starts clean so a plain reset does not touch the cloud.
 */
export function resetStorage(next: AppData, opts: { force?: boolean } = {}) {
  ensureLoaded();
  clearAllKeys();
  const prevUser = getSyncMeta().userId;
  const meta = emptySync();
  meta.userId = prevUser;
  if (opts.force) {
    const stamp = new Date().toISOString();
    for (const k of SYNC_KEYS) meta.modified[k] = stamp;
    meta.force = [...SYNC_KEYS];
  }
  saveSyncMeta(meta);
  let error: string | null = null;
  for (const key of KEYS) {
    const e = writeKey(key, next[SLICES[key]]);
    if (e) error = e;
  }
  snapshot = { ...next, ready: true, storageError: error };
  emit();
}

/** Replace slices with data that came from the cloud. It is not counted as a local change. */
export function applyRemote(slices: Partial<Record<SyncKey, unknown>>, stamps: Partial<Record<SyncKey, string>>) {
  ensureLoaded();
  const next: AppData = { ...snapshot };
  const meta = getSyncMeta();
  let error = snapshot.storageError;
  for (const k of Object.keys(slices) as SyncKey[]) {
    const raw = slices[k];
    switch (k) {
      case "items": next.items = sanitizeItems(raw); break;
      case "progress": next.progress = sanitizeProgress(raw); break;
      case "sentences": next.sentences = sanitizeSentences(raw); break;
      case "activity": next.activity = sanitizeActivity(raw); break;
      case "topics": next.customTopics = sanitizeTopics(raw); break;
      case "attempts": next.attempts = sanitizeAttempts(raw); break;
      case "practice": next.practice = sanitizePractice(raw); break;
      case "settings": next.settings = sanitizeSettings(raw); break;
    }
    const e = writeKey(k, next[SLICES[k]]);
    if (e) error = e;
    if (stamps[k]) {
      meta.modified[k] = stamps[k];
      meta.pushed[k] = stamps[k];
    }
  }
  saveSyncMeta(meta);
  applyingRemote = true;
  snapshot = { ...next, ready: true, storageError: error };
  emit();
  applyingRemote = false;
}
