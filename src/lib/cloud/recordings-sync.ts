import type { SupabaseClient } from "@supabase/supabase-js";
import { extensionFor, listRecordings, saveRecording, type Recording } from "../recordings";

const SYNCED = "kursora:sync:rec";
const BUCKET = "recordings";

const readSynced = (): Set<string> => {
  try {
    return new Set(JSON.parse(window.localStorage.getItem(SYNCED) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
};
const writeSynced = (s: Set<string>) => {
  try {
    window.localStorage.setItem(SYNCED, JSON.stringify([...s]));
  } catch {
    /* best effort */
  }
};

/** Used when another account signs in on this device: its recordings have nothing to do with these ids. */
export function forgetSyncedRecordings() {
  try {
    window.localStorage.removeItem(SYNCED);
  } catch {
    /* best effort */
  }
}

interface Row { id: string; created_at: string; part: number; topic: string; question: string; duration_sec: number; mime: string; path: string }

/**
 * Two-way sync of voice recordings. A recording that was synced before and is now missing from the
 * cloud was deleted elsewhere, so it is removed here; anything new on either side is copied across.
 */
export async function syncRecordings(db: SupabaseClient, userId: string): Promise<{ up: number; down: number; removed: number }> {
  const { data, error } = await db.from("recordings").select("id,created_at,part,topic,question,duration_sec,mime,path");
  if (error) throw new Error(error.message);
  const remote = new Map((data as Row[]).map((r) => [r.id, r]));
  const local = await listRecordings();
  const synced = readSynced();
  const localIds = new Set(local.map((r) => r.id));
  const result = { up: 0, down: 0, removed: 0 };

  for (const rec of local) {
    if (remote.has(rec.id)) {
      synced.add(rec.id);
      continue;
    }
    if (synced.has(rec.id)) {
      const { deleteRecordingLocalOnly } = await import("../recordings");
      await deleteRecordingLocalOnly(rec.id);
      synced.delete(rec.id);
      result.removed++;
      continue;
    }
    const path = `${userId}/${rec.id}.${extensionFor(rec.mime)}`;
    const up = await db.storage.from(BUCKET).upload(path, rec.blob, { contentType: rec.mime.split(";")[0], upsert: true });
    if (up.error) throw new Error(up.error.message);
    const ins = await db.from("recordings").upsert({
      id: rec.id, user_id: userId, created_at: rec.createdAt, part: rec.part, topic: rec.topic, question: rec.question,
      duration_sec: rec.durationSec, mime: rec.mime, path,
    });
    if (ins.error) throw new Error(ins.error.message);
    synced.add(rec.id);
    result.up++;
  }

  for (const [id, r] of remote) {
    if (localIds.has(id)) continue;
    const dl = await db.storage.from(BUCKET).download(r.path);
    if (dl.error || !dl.data) throw new Error(dl.error?.message ?? "Download failed");
    const rec: Recording = {
      id, createdAt: r.created_at, part: (r.part as 1 | 2 | 3) || 1, topic: r.topic, question: r.question,
      durationSec: r.duration_sec, mime: r.mime, blob: dl.data,
    };
    await saveRecording(rec);
    synced.add(id);
    result.down++;
  }
  writeSynced(synced);
  return result;
}

/** Remove one recording from the cloud (called when you delete it here). */
export async function deleteRemoteRecording(db: SupabaseClient, id: string) {
  const { data } = await db.from("recordings").select("path").eq("id", id).maybeSingle();
  if (data?.path) await db.storage.from(BUCKET).remove([data.path as string]);
  await db.from("recordings").delete().eq("id", id);
  const synced = readSynced();
  synced.delete(id);
  writeSynced(synced);
}

export async function wipeRemoteRecordings(db: SupabaseClient) {
  const { data } = await db.from("recordings").select("id,path");
  const rows = (data ?? []) as { id: string; path: string }[];
  if (rows.length) {
    await db.storage.from(BUCKET).remove(rows.map((r) => r.path));
    await db.from("recordings").delete().in("id", rows.map((r) => r.id));
  }
  writeSynced(new Set());
}
