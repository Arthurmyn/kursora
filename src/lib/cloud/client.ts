import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// These must be written out in full so Next.js can inline them at build time.
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const cloudConfigured = Boolean(URL && KEY);

let client: SupabaseClient | null = null;

/** The Supabase client, or null when the app was built without the two environment variables. */
export function getClient(): SupabaseClient | null {
  if (!cloudConfigured || typeof window === "undefined") return null;
  client ??= createClient(URL!, KEY!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  return client;
}
