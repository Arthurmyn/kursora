import { emptyData } from "../validate";
import { clearRecordings } from "../recordings";
import { getSnapshot, resetStorage, saveSyncMeta } from "../store";
import { getClient } from "./client";
import { forgetSyncedRecordings } from "./recordings-sync";

/** Reads the JSON error the account function answers with, or falls back to the transport message. */
async function functionError(error: unknown): Promise<string> {
  const res = (error as { context?: Response }).context;
  const detail = res ? await res.json().catch(() => null) : null;
  return (detail as { error?: string } | null)?.error ?? (error instanceof Error ? error.message : String(error));
}

/**
 * Deletes the signed-in account for good: recordings in the cloud, every synced row and the login.
 * Then clears this browser's copy, so nothing of the account is left on the device.
 */
export async function deleteAccount(): Promise<string | null> {
  const db = getClient();
  if (!db) return "Accounts are not configured.";
  const { error } = await db.functions.invoke("account", { body: { action: "delete" } });
  if (error) return functionError(error);
  resetStorage({ ...emptyData(), meta: { seeded: true, version: 1, plan: getSnapshot().meta.plan } });
  saveSyncMeta({ userId: null, modified: {}, pushed: {}, force: [] });
  forgetSyncedRecordings();
  await clearRecordings().catch((e) => console.error("Could not clear local recordings", e));
  // The login no longer exists; drop the local session without asking the server.
  await db.auth.signOut({ scope: "local" });
  return null;
}

export interface AdminAccount {
  user_id: string;
  email: string;
  created_at: string;
  access_until: string | null;
  max_devices: number;
  is_admin: boolean;
  note: string;
  devices: number;
  last_seen: string | null;
  consented: boolean;
}

const need = () => {
  const db = getClient();
  if (!db) throw new Error("Accounts are not configured.");
  return db;
};

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await need().rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const admin = {
  list: () => rpc<AdminAccount[]>("admin_list_accounts"),
  extend: (userId: string, months: number) => rpc<string>("admin_extend_access", { p_user: userId, p_months: months }),
  setUntil: (userId: string, until: string | null) => rpc<void>("admin_set_access_until", { p_user: userId, p_until: until }),
  setMaxDevices: (userId: string, max: 1 | 2) => rpc<void>("admin_set_max_devices", { p_user: userId, p_max: max }),
  resetDevices: (userId: string) => rpc<void>("admin_reset_devices", { p_user: userId }),
  setNote: (userId: string, note: string) => rpc<void>("admin_set_note", { p_user: userId, p_note: note }),
  async create(input: { email: string; password: string; months: number; maxDevices: 1 | 2 }): Promise<void> {
    const { error } = await need().functions.invoke("account", { body: { action: "create", ...input } });
    if (error) throw new Error(await functionError(error));
  },
};
