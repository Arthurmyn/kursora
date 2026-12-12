import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// These must be written out in full so Next.js can inline them at build time.
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const cloudConfigured = Boolean(URL && KEY);

// Outside the "kursora:" prefix on purpose: resetting app data must not make this browser a new device.
const DEVICE_KEY = "kursora-device";
let deviceId: string | null = null;

/**
 * A random id this browser keeps for good. The server counts an account's devices by it
 * (claim_device) and row level security checks it on every request (x-device-id header).
 */
export function getDeviceId(): string {
  if (deviceId) return deviceId;
  try {
    const saved = window.localStorage.getItem(DEVICE_KEY);
    if (saved && /^[A-Za-z0-9-]{16,64}$/.test(saved)) return (deviceId = saved);
    deviceId = crypto.randomUUID();
    window.localStorage.setItem(DEVICE_KEY, deviceId);
  } catch {
    // Storage blocked (private mode in some browsers): the id lives for this page only.
    deviceId ??= crypto.randomUUID();
  }
  return deviceId;
}

/** "Chrome on macOS": shown in the admin list so devices can be told apart. */
export function deviceLabel(): string {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "unknown OS";
  return `${browser} on ${os}`;
}

let client: SupabaseClient | null = null;

/** The Supabase client, or null when the app was built without the two environment variables. */
export function getClient(): SupabaseClient | null {
  if (!cloudConfigured || typeof window === "undefined") return null;
  client ??= createClient(URL!, KEY!, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    global: { headers: { "x-device-id": getDeviceId() } },
  });
  return client;
}
