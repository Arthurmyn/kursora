"use client";

import { useMemo, useSyncExternalStore } from "react";
import * as A from "@/lib/actions";
import { getServerSnapshot, getSnapshot, resetStorage, subscribe, update } from "@/lib/store";
import type { TestAttempt } from "@/lib/tests/types";
import type { Rating, Settings, VocabItem } from "@/lib/types";

export function useSnapshot() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Bound mutations. Stable across renders. */
export const actions = {
  addItems: (items: VocabItem[], source?: string) => update((d) => A.addItems(d, items, { source })),
  updateItem: (id: string, patch: Partial<VocabItem>) => update((d) => A.updateItem(d, id, patch)),
  deleteItem: (id: string) => update((d) => A.deleteItem(d, id)),
  toggleFavorite: (id: string) => update((d) => A.toggleFavorite(d, id)),
  markLearned: (id: string) => update((d) => A.markLearned(d, id)),
  undoLearned: (id: string) => update((d) => A.undoLearned(d, id)),
  setMastered: (id: string, v: boolean) => update((d) => A.setMastered(d, id, v)),
  rate: (id: string, rating: Rating) => update((d) => A.rateItem(d, id, rating)),
  logSession: (count: number, detail: string) => update((d) => A.logSession(d, count, detail)),
  saveSentence: (draft: A.SentenceDraft) => update((d) => A.saveSentence(d, draft)),
  deleteSentence: (id: string) => update((d) => A.deleteSentence(d, id)),
  setSentenceNote: (id: string, note: string) => update((d) => A.setSentenceNote(d, id, note)),
  resolveSentence: (id: string, v: boolean) => update((d) => A.setSentenceResolved(d, id, v)),
  addAttempt: (a: TestAttempt) => update((d) => A.addAttempt(d, a)),
  deleteAttempt: (id: string) => update((d) => A.deleteAttempt(d, id)),
  addPractice: (r: Parameters<typeof A.addPractice>[1]) => update((d) => A.addPractice(d, r)),
  addTopic: (name: string) => update((d) => A.addTopic(d, name)),
  removeTopic: (name: string) => update((d) => A.removeTopic(d, name)),
  updateSettings: (patch: Partial<Settings>) => update((d) => A.updateSettings(d, patch)),
  loadSamples: () => update(A.loadSamples),
  loadPlan: () => update(A.loadPlan),
  resetAll: () => resetStorage(A.resetAll()),
  replaceAll: (next: Parameters<typeof A.replaceAll>[1]) => resetStorage(A.replaceAll(A.resetAll(), next), { force: true }),
};

export function useApp() {
  const snap = useSnapshot();
  return useMemo(() => ({ ...snap, actions }), [snap]);
}
