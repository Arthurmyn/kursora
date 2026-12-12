const PREFIX = "kursora:";

export const KEYS = ["items", "progress", "sentences", "activity", "topics", "attempts", "practice", "settings", "meta"] as const;
export type StorageKey = (typeof KEYS)[number];

export type ReadResult = { status: "missing" } | { status: "invalid"; raw: string } | { status: "ok"; value: unknown };

export function readKey(key: StorageKey): ReadResult {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw === null) return { status: "missing" };
    try {
      return { status: "ok", value: JSON.parse(raw) };
    } catch {
      return { status: "invalid", raw };
    }
  } catch {
    return { status: "missing" };
  }
}

/** Returns an error message, or null on success. */
export function writeKey(key: StorageKey, value: unknown): string | null {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return null;
  } catch (e) {
    const quota = e instanceof DOMException && (e.name === "QuotaExceededError" || e.code === 22);
    return quota
      ? "Browser storage is full. Export your data and free some space."
      : "Browser storage is unavailable, so changes will not survive a refresh.";
  }
}

export function backupInvalid(key: StorageKey, raw: string) {
  try {
    window.localStorage.setItem(`${PREFIX}backup:${key}:${Date.now()}`, raw);
  } catch {
    /* nothing more we can do */
  }
}

export function clearAllKeys() {
  try {
    for (const k of KEYS) window.localStorage.removeItem(PREFIX + k);
    // Unfinished test drafts go too.
    for (const k of Object.keys(window.localStorage)) if (k.startsWith(PREFIX + "draft:")) window.localStorage.removeItem(k);
    window.localStorage.removeItem(PREFIX + "sync");
  } catch {
    /* ignore */
  }
}

export function readThemeSetting(): string | null {
  const r = readKey("settings");
  if (r.status === "ok" && typeof r.value === "object" && r.value !== null) {
    const t = (r.value as { theme?: unknown }).theme;
    return typeof t === "string" ? t : null;
  }
  return null;
}
