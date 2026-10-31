import type { SyncKey } from "../store";
import type { TestAttempt } from "../tests/types";
import type { Activity, PracticeResult, Progress, Sentence, VocabItem } from "../types";

/**
 * Combines this device's copy of a slice with the cloud copy when both changed since they were
 * last in step. Lists of events are unioned by id so nothing recorded on either device is lost.
 * Known limit: deletions made on one device can come back after such a merge.
 */
function unionById<T extends { id: string }>(local: T[], remote: T[], pick?: (l: T, r: T) => T): T[] {
  const map = new Map<string, T>();
  for (const r of remote) map.set(r.id, r);
  for (const l of local) {
    const r = map.get(l.id);
    map.set(l.id, r && pick ? pick(l, r) : l);
  }
  return [...map.values()];
}

const stamp = (p: Progress) => p.lastReviewed ?? p.learnedAt ?? "";

export function mergeSlice(key: SyncKey, local: unknown, remote: unknown, localIsNewer: boolean): unknown {
  switch (key) {
    case "activity": {
      const all = unionById(local as Activity[], remote as Activity[]);
      return all.sort((a, b) => (a.at < b.at ? -1 : 1)).slice(-4000);
    }
    case "attempts": {
      const all = unionById(local as TestAttempt[], remote as TestAttempt[]);
      return all.sort((a, b) => (a.finishedAt < b.finishedAt ? 1 : -1));
    }
    case "practice": {
      const all = unionById(local as PracticeResult[], remote as PracticeResult[]);
      return all.sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 150);
    }
    case "sentences": {
      const all = unionById(local as Sentence[], remote as Sentence[], (l, r) => (r.updatedAt > l.updatedAt ? r : l));
      return all.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    }
    case "progress": {
      const l = local as Record<string, Progress>;
      const r = remote as Record<string, Progress>;
      const out: Record<string, Progress> = { ...r };
      for (const [id, p] of Object.entries(l)) out[id] = !r[id] || stamp(p) >= stamp(r[id]) ? p : r[id];
      return out;
    }
    case "items":
      return unionById(local as VocabItem[], remote as VocabItem[], (l, r) => (localIsNewer ? l : r));
    case "topics":
      return [...new Set([...(remote as string[]), ...(local as string[])])];
    case "settings":
      return localIsNewer ? local : remote;
  }
}
