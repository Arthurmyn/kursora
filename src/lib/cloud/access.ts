import { PRIVACY_VERSION } from "../site";
import { cloudConfigured, deviceLabel, getClient, getDeviceId } from "./client";
import { clearContentCookies, writeContentCookies } from "./content-cookie";
import { adoptLocalData, getCloudState, setSyncAllowed, startCloud, subscribeCloud } from "./sync";

/**
 * Whether this person may use the platform on this browser. The server decides (claim_device);
 * this module only asks and remembers the answer. The gate in app/app/layout.tsx renders it.
 */
export type Access =
  | { status: "checking" }
  /** Built without Supabase (local development): the app runs on this device only. */
  | { status: "local" }
  | { status: "signed-out" }
  | { status: "consent" }
  | { status: "no_access"; accessUntil: string | null }
  | { status: "device_limit"; maxDevices: number; used: number }
  | { status: "ok"; accessUntil: string | null; isAdmin: boolean }
  | { status: "error"; message: string };

interface ClaimReply {
  ok: boolean;
  reason?: "consent" | "no_access" | "device_limit";
  access_until: string | null;
  max_devices: number;
  used: number;
  is_admin: boolean;
}

const SERVER: Access = { status: "checking" };
let state: Access = SERVER;
const listeners = new Set<() => void>();
const set = (next: Access) => {
  state = next;
  setSyncAllowed(next.status === "ok");
  listeners.forEach((l) => l());
};

export const getAccess = () => state;
export const getAccessServer = () => SERVER;
export function subscribeAccess(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

const RECHECK_MS = 10 * 60_000;
let checkedFor: string | null = null;
let checkedAt = 0;
let inFlight: Promise<void> | null = null;

/** Asks the server again. Called on start, after accepting the policy, and every few minutes. */
export function recheckAccess(): Promise<void> {
  const db = getClient();
  const email = getCloudState().email;
  if (!db || !email) return Promise.resolve();
  inFlight ??= (async () => {
    try {
      const { data, error } = await db.rpc("claim_device", { p_device_id: getDeviceId(), p_label: deviceLabel(), p_consent_version: PRIVACY_VERSION });
      if (error) throw error;
      const r = data as ClaimReply;
      checkedAt = Date.now();
      if (r.ok) {
        const session = (await db.auth.getSession()).data.session;
        if (session) {
          await adoptLocalData(session.user.id);
          // Before the app shows, so the first test opened already carries the cookie.
          writeContentCookies(session.access_token, getDeviceId(), session.expires_at);
        }
        set({ status: "ok", accessUntil: r.access_until, isAdmin: r.is_admin });
      }
      else if (r.reason === "consent") set({ status: "consent" });
      else if (r.reason === "device_limit") set({ status: "device_limit", maxDevices: r.max_devices, used: r.used });
      else set({ status: "no_access", accessUntil: r.access_until });
    } catch (e) {
      const msg = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e);
      // A dropped connection on a later check keeps the session usable; only the first check must succeed.
      if (state.status === "ok" && /fetch|network|load failed/i.test(msg)) return;
      set({
        status: "error",
        message: /claim_device|PGRST202|schema cache/i.test(msg)
          ? "The server is not set up for accounts yet (run supabase/schema.sql)."
          : /fetch|network|load failed/i.test(msg) ? "Cannot reach the server. Check your connection and try again." : msg,
      });
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

export async function acceptConsents(): Promise<string | null> {
  const db = getClient();
  if (!db) return "Accounts are not configured.";
  const { error } = await db.rpc("accept_consents", { p_version: PRIVACY_VERSION });
  if (error) return error.message;
  await recheckAccess();
  return null;
}

let started = false;

/** Follows the sign-in state and checks access whenever the signed-in account changes. Safe to call repeatedly. */
export function startAccess() {
  if (started || typeof window === "undefined") return;
  started = true;
  if (!cloudConfigured) {
    set({ status: "local" });
    return;
  }
  startCloud();
  // Keeps the file-access cookies in step with the session: a refreshed token replaces the old one.
  getClient()?.auth.onAuthStateChange((_event, session) => {
    if (session) writeContentCookies(session.access_token, getDeviceId(), session.expires_at);
    else clearContentCookies();
  });
  const follow = () => {
    const c = getCloudState();
    if (c.status === "starting" || c.status === "unconfigured") return;
    if (c.status === "signed-out" || !c.email) {
      checkedFor = null;
      if (state.status !== "signed-out") set({ status: "signed-out" });
      return;
    }
    if (checkedFor !== c.email) {
      checkedFor = c.email;
      set({ status: "checking" });
      void recheckAccess();
    }
  };
  subscribeCloud(follow);
  follow();

  // Access can end, or an admin can reset devices, while the app stays open.
  const stale = () => {
    if (document.visibilityState === "visible" && checkedFor && Date.now() - checkedAt > RECHECK_MS) void recheckAccess();
  };
  document.addEventListener("visibilitychange", stale);
  setInterval(stale, RECHECK_MS);
}
