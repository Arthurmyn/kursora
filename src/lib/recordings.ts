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

const DB = "kursora-recordings";
/** The database name used before the product was renamed. Its recordings are moved once, then it is deleted. */
const LEGACY_DB = "lexis-recordings";
const STORE = "recordings";
const listeners = new Set<() => void>();

function openNamed(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB is not available in this browser."));
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Could not open recording storage."));
  });
}

function readAll(db: IDBDatabase): Promise<Recording[]> {
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result as Recording[]);
    req.onerror = () => reject(req.error ?? new Error("Could not read recordings."));
  });
}

function putAll(db: IDBDatabase, rows: Recording[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    for (const r of rows) store.put(r);
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error ?? new Error("Could not copy recordings."));
  });
}

/** Copies recordings from the legacy database, if this browser has one, and deletes it afterwards. */
async function migrateLegacy(): Promise<void> {
  // Without databases() there is no way to check for the old database without creating it.
  if (typeof indexedDB === "undefined" || typeof indexedDB.databases !== "function") return;
  const names = (await indexedDB.databases()).map((d) => d.name);
  if (!names.includes(LEGACY_DB)) return;
  const legacy = await openNamed(LEGACY_DB);
  try {
    const rows = await readAll(legacy);
    if (rows.length) {
      const target = await openNamed(DB);
      try {
        await putAll(target, rows);
      } finally {
        target.close();
      }
    }
  } finally {
    legacy.close();
  }
  indexedDB.deleteDatabase(LEGACY_DB);
}

let migration: Promise<void> | null = null;

function open(): Promise<IDBDatabase> {
  migration ??= migrateLegacy().catch((e) => {
    // The old recordings stay where they were and the move is tried again on the next page load.
    console.error("Moving recordings to the new storage failed", e);
  });
  return migration.then(() => openNamed(DB));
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
