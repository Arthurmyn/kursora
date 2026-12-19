import type { Session } from "@supabase/supabase-js";
import {
  applyRemote, getSnapshot, getSyncMeta, isApplyingRemote, resetStorage, saveSyncMeta, subscribe, SYNC_KEYS, type SyncKey,
} from "../store";
import { emptyData } from "../validate";
import { cloudConfigured, getClient } from "./client";
import { mergeSlice } from "./merge";
import { deleteRemoteRecording, forgetSyncedRecordings, syncRecordings, wipeRemoteRecordings } from "./recordings-sync";
import { clearRecordings, onRecordingsChange, setRecordingDeleteHook } from "../recordings";
import { PRIVACY_VERSION } from "../site";

export type CloudStatus = "unconfigured" | "starting" | "signed-out" | "idle" | "syncing" | "error";
export interface CloudState {
  status: CloudStatus;
  email: string | null;
  lastSyncedAt: string | null;
  error: string | null;
  details: string;
}

const SERVER: CloudState = { status: "unconfigured", email: null, lastSyncedAt: null, error: null, details: "" };
let state: CloudState = cloudConfigured ? { ...SERVER, status: "starting" } : SERVER;
const listeners = new Set<() => void>();
const set = (patch: Partial<CloudState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
export const getCloudState = () => state;
export const getCloudServerState = () => SERVER;
export function subscribeCloud(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

const slice = (key: SyncKey): unknown => {
  const s = getSnapshot();
  return key === "topics" ? s.customTopics : s[key];
};

let session: Session | null = null;
let running = false;
let rerun = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let started = false;

/**
 * Timestamps come in two spellings: the browser writes "…:00.123Z", Postgres answers "…:00.123456+00:00".
 * Comparing them as strings made every own upload look like a remote change, and merges then brought
 * deleted entries back. Compare instants instead (microseconds are cut to what Date can read).
 */
export const toMs = (s: string | undefined): number => (s ? Date.parse(s.replace(/(\.\d{3})\d+/, "$1")) || 0 : 0);

const dirty = (key: SyncKey) => {
  const m = getSyncMeta();
  return !!m.modified[key] && (toMs(m.modified[key]) > toMs(m.pushed[key]) || m.force.includes(key));
};
const anyDirty = () => SYNC_KEYS.some(dirty);

function describe(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e);
  if (/failed to fetch|networkerror|load failed/i.test(msg)) return "Cannot reach the cloud. Check your connection; your data is safe on this device.";
  if (/relation .* does not exist|schema cache|42P01|PGRST205/i.test(msg)) return "The database tables are missing. Run supabase/schema.sql in the Supabase SQL editor.";
  if (/bucket not found/i.test(msg)) return "The recordings bucket is missing. Run supabase/schema.sql in the Supabase SQL editor.";
  return msg;
}

// Sync waits until the access check (claim_device) has registered this browser:
// before that, row level security refuses every read and write.
let allowed = false;
export function setSyncAllowed(value: boolean) {
  allowed = value;
  if (value) scheduleSync(100);
}

export function scheduleSync(delay = 3500) {
  if (!session || !allowed) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void syncNow(), delay);
}

interface Row { key: string; value: unknown; updated_at: string }

/**
 * Makes this browser's local data belong to the given account. If it belongs to another account,
 * it is cleared: merging would copy one person's words, results and recordings into someone else's
 * account. The access gate calls this before showing the app, so nobody sees the previous data.
 * On a first sign-in (no owner yet) the local data was made by this person and is merged on sync.
 */
export async function adoptLocalData(userId: string): Promise<void> {
  const meta = getSyncMeta();
  if (meta.userId === userId) return;
  if (meta.userId) {
    resetStorage({ ...emptyData(), meta: { seeded: true, version: 1, plan: getSnapshot().meta.plan } });
    await clearRecordings();
    forgetSyncedRecordings();
    saveSyncMeta({ userId, modified: {}, pushed: {}, force: [] });
  } else {
    saveSyncMeta({ userId, modified: meta.modified, pushed: {}, force: meta.force });
  }
}

export async function syncNow(): Promise<void> {
  const db = getClient();
  if (!db || !session || !allowed) return;
  if (running) {
    rerun = true;
    return;
  }
  running = true;
  set({ status: "syncing", error: null });
  try {
    const userId = session.user.id;
    await adoptLocalData(userId);

    const { data, error } = await db.from("user_data").select("key,value,updated_at");
    if (error) throw error;
    const remote = new Map((data as Row[]).map((r) => [r.key, r]));

    const pull: Partial<Record<SyncKey, unknown>> = {};
    const stamps: Partial<Record<SyncKey, string>> = {};
    const push: SyncKey[] = [];
    const merged: Partial<Record<SyncKey, unknown>> = {};

    for (const key of SYNC_KEYS) {
      const r = remote.get(key);
      const m = getSyncMeta();
      const isDirty = dirty(key);
      const remoteChanged = !!r && toMs(r.updated_at) !== toMs(m.pushed[key]);
      if (!r) {
        if (m.modified[key]) push.push(key);
      } else if (m.force.includes(key)) {
        push.push(key);
      } else if (!isDirty) {
        if (remoteChanged) {
          pull[key] = r.value;
          stamps[key] = r.updated_at;
        }
      } else if (!remoteChanged) {
        push.push(key);
      } else {
        const localNewer = toMs(m.modified[key]) > toMs(r.updated_at);
        merged[key] = mergeSlice(key, slice(key), r.value, localNewer);
        push.push(key);
      }
    }

    if (Object.keys(pull).length) applyRemote(pull, stamps);
    if (Object.keys(merged).length) {
      applyRemote(merged, {});
      // A merge is a local change that must also reach the cloud.
      const mm = getSyncMeta();
      const stampNow = new Date().toISOString();
      for (const k of Object.keys(merged) as SyncKey[]) mm.modified[k] = stampNow;
      saveSyncMeta(mm);
    }

    if (push.length) {
      const now = new Date().toISOString();
      const rows = push.map((key) => ({ user_id: userId, key, value: slice(key), updated_at: now }));
      const res = await db.from("user_data").upsert(rows, { onConflict: "user_id,key" });
      if (res.error) throw res.error;
      const mm = getSyncMeta();
      for (const key of push) {
        mm.pushed[key] = now;
        mm.modified[key] = now;
      }
      mm.force = mm.force.filter((k) => !push.includes(k));
      saveSyncMeta(mm);
    }

    const rec = await syncRecordings(db, userId);
    const parts = [
      push.length ? `${push.length} uploaded` : "",
      Object.keys(pull).length + Object.keys(merged).length ? `${Object.keys(pull).length + Object.keys(merged).length} updated from the cloud` : "",
      rec.up ? `${rec.up} recording${rec.up > 1 ? "s" : ""} uploaded` : "",
      rec.down ? `${rec.down} recording${rec.down > 1 ? "s" : ""} downloaded` : "",
    ].filter(Boolean);
    set({ status: "idle", lastSyncedAt: new Date().toISOString(), error: null, details: parts.join(" · ") || "Everything is up to date" });
  } catch (e) {
    set({ status: "error", error: describe(e) });
  } finally {
    running = false;
    if (rerun) {
      rerun = false;
      scheduleSync(500);
    }
  }
}

function setSession(s: Session | null) {
  session = s;
  if (!s) allowed = false;
  if (s) {
    set({ status: "idle", email: s.user.email ?? null });
    scheduleSync(100);
  } else {
    set({ status: "signed-out", email: null, lastSyncedAt: null, error: null, details: "" });
  }
}

/** Start the cloud layer once, in the browser. Safe to call repeatedly. */
export function startCloud() {
  if (started || typeof window === "undefined") return;
  started = true;
  const db = getClient();
  if (!db) return;

  void db.auth.getSession().then(({ data }) => setSession(data.session));
  db.auth.onAuthStateChange((_event, s) => {
    if ((s?.user.id ?? null) !== (session?.user.id ?? null)) setSession(s);
    else session = s;
  });

  subscribe(() => {
    if (!session || isApplyingRemote()) return;
    if (anyDirty()) scheduleSync();
  });
  onRecordingsChange(() => scheduleSync(2000));
  setRecordingDeleteHook((id) => {
    const c = getClient();
    if (c && session) void deleteRemoteRecording(c, id).catch(() => scheduleSync(2000));
  });

  const refresh = () => {
    if (document.visibilityState === "visible" && session) scheduleSync(300);
  };
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("online", refresh);
  setInterval(refresh, 120_000);
}

/**
 * Creates an account. Both consents were ticked on the form; they travel as user metadata and the
 * database trigger (handle_new_user) stores them in public.consents together with the policy version.
 */
export async function signUp(
  email: string,
  password: string,
  name: { first: string; last: string },
): Promise<{ error?: string; needsConfirm?: boolean }> {
  const db = getClient();
  if (!db) return { error: "Accounts are not configured." };
  const clip = (s: string) => s.trim().slice(0, NAME_MAX);
  const { data, error } = await db.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/app`,
      data: { consent_version: PRIVACY_VERSION, adult: true, first_name: clip(name.first), last_name: clip(name.last) },
    },
  });
  if (error) return { error: error.message };
  if (!data.session) return { needsConfirm: true };
  return {};
}

/** Longest first or last name stored in the account metadata. */
export const NAME_MAX = 60;

export type OAuthProvider = "google" | "apple";

/** Whether the provider is switched on in Supabase (a public setting). Unknown counts as on. */
async function providerEnabled(provider: OAuthProvider): Promise<boolean> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
    });
    const settings = (await res.json()) as { external?: Record<string, boolean> };
    return settings.external?.[provider] !== false;
  } catch {
    return true;
  }
}

/**
 * Signs in or creates an account with Google or Apple. Consents cannot travel through the redirect,
 * so a new account arrives without them and the access gate asks for both before the platform opens.
 * A switched-off provider is reported here: redirecting to it would end on a raw error page.
 */
export async function signInWithProvider(provider: OAuthProvider): Promise<{ disabled?: boolean; error?: string }> {
  const db = getClient();
  if (!db) return { error: "Accounts are not configured." };
  if (!(await providerEnabled(provider))) return { disabled: true };
  const { error } = await db.auth.signInWithOAuth({ provider, options: { redirectTo: `${window.location.origin}/app` } });
  return error ? { error: error.message } : {};
}

export async function signIn(email: string, password: string): Promise<{ error?: string }> {
  const db = getClient();
  if (!db) return { error: "Accounts are not configured." };
  const { error } = await db.auth.signInWithPassword({ email, password });
  return error ? { error: error.message } : {};
}

/** Uploads what is not in the cloud yet, then signs out. */
export async function signOut() {
  if (session && allowed && anyDirty()) await syncNow();
  await getClient()?.auth.signOut();
}

export async function requestPasswordReset(email: string): Promise<string | null> {
  const db = getClient();
  if (!db) return "Accounts are not configured.";
  const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
  return error ? error.message : null;
}

export async function updatePassword(password: string): Promise<string | null> {
  const db = getClient();
  if (!db) return "Accounts are not configured.";
  const { error } = await db.auth.updateUser({ password });
  return error ? error.message : null;
}

/** Delete this account's cloud copy (data and recordings). Local data stays. */
export async function wipeCloud(): Promise<string | null> {
  const db = getClient();
  if (!db || !session) return "Sign in first.";
  try {
    const { error } = await db.from("user_data").delete().eq("user_id", session.user.id);
    if (error) throw error;
    await wipeRemoteRecordings(db);
    const m = getSyncMeta();
    saveSyncMeta({ userId: m.userId, modified: {}, pushed: {}, force: [] });
    set({ details: "Cloud copy erased" });
    return null;
  } catch (e) {
    return describe(e);
  }
}

/** Start from the cloud copy: drop local data and pull everything down. */
export async function restoreFromCloud(): Promise<string | null> {
  if (!session) return "Sign in first.";
  resetStorage({ ...emptyData(), meta: { seeded: true, version: 1, plan: getSnapshot().meta.plan } });
  await syncNow();
  return state.error;
}

