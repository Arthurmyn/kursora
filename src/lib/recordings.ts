import type { Transcript } from "./transcribe";

/** Voice recordings live in IndexedDB: audio blobs are far too big for localStorage. */
export interface Recording {
  id: string;
  createdAt: string;
  part: 1 | 2 | 3;
  topic: string;
  question: string;
  durationSec: number;
  mime: string;
  blob: Blob;
  /** Set after "Transcribe". Kept on this device only. */
  transcript?: Transcript;
}

const DB = "lexis-recordings";
const STORE = "recordings";
const listeners = new Set<() => void>();

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB is not available in this browser."));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Could not open recording storage."));
  });
}

function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => {
          db.close();
          resolve(req.result);
        };
        tx.onerror = tx.onabort = () => {
          db.close();
          reject(tx.error ?? new Error("Recording storage failed."));
        };
      }),
  );
}

const emit = () => listeners.forEach((l) => l());

export function onRecordingsChange(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export async function listRecordings(): Promise<Recording[]> {
  const all = await run<Recording[]>("readonly", (s) => s.getAll());
  return all.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function saveRecording(r: Recording): Promise<void> {
  await run("readwrite", (s) => s.put(r));
  emit();
}

let afterDelete: ((id: string) => void) | null = null;

/** Lets the cloud layer remove the remote copy when a recording is deleted here. */
export function setRecordingDeleteHook(fn: ((id: string) => void) | null) {
  afterDelete = fn;
}

/** Delete without telling the cloud (used when the cloud copy is already gone). */
export async function deleteRecordingLocalOnly(id: string): Promise<void> {
  await run("readwrite", (s) => s.delete(id));
  emit();
}

export async function deleteRecording(id: string): Promise<void> {
  await deleteRecordingLocalOnly(id);
  afterDelete?.(id);
}

export async function clearRecordings(): Promise<void> {
  await run("readwrite", (s) => s.clear());
  emit();
}

export function extensionFor(mime: string) {
  if (mime.includes("mp4")) return "m4a";
  if (mime.includes("ogg")) return "ogg";
  return "webm";
}
