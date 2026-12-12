/**
 * Tests that were opened but not finished. Reading and Writing keep a draft under kursora:draft:<id>;
 * embedded tests have no draft, so opening one leaves a small marker until its result is saved.
 */
const draftKey = (id: string) => `kursora:draft:${id}`;
const markKey = (id: string) => `kursora:started:${id}`;

const has = (key: string) => {
  try {
    return window.localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
};

export const hasDraft = (id: string) => has(draftKey(id));
export const isStarted = (id: string) => has(draftKey(id)) || has(markKey(id));

export function markStarted(id: string) {
  try {
    if (!has(markKey(id))) window.localStorage.setItem(markKey(id), new Date().toISOString());
  } catch {
    /* best effort */
  }
}

export function clearStarted(id: string) {
  try {
    window.localStorage.removeItem(markKey(id));
  } catch {
    /* best effort */
  }
}

const listeners = new Set<() => void>();
export const subscribeStarted = (l: () => void) => {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
};
/** Tell this tab's lists that a marker changed (the storage event only fires in other tabs). */
export const notifyStarted = () => listeners.forEach((l) => l());
