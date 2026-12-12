// Supabase Edge Function (Deno). Deploy with: supabase functions deploy account
//
// Account actions that need the service role, each checked here:
//   { action: "delete" }  The caller deletes their own account: recordings in Storage, then the auth user.
//                         Every table row goes with it (foreign keys are ON DELETE CASCADE).
//   { action: "create", email, password, months?, maxDevices? }
//                         An admin creates a ready-made account for a student. The student accepts the
//                         privacy policy and confirms their age at first sign-in.
import { createClient } from "npm:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) ?? "";
const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
const BUCKET = "recordings";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type, x-device-id",
  "access-control-allow-methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json" } });

async function removeRecordings(userId: string) {
  // Listed page by page: list() returns at most `limit` entries.
  for (;;) {
    const { data, error } = await admin.storage.from(BUCKET).list(userId, { limit: 1000 });
    if (error) throw new Error(`list recordings: ${error.message}`);
    if (!data?.length) return;
    const { error: rmError } = await admin.storage.from(BUCKET).remove(data.map((f) => `${userId}/${f.name}`));
    if (rmError) throw new Error(`remove recordings: ${rmError.message}`);
    if (data.length < 1000) return;
  }
}

async function deleteSelf(userId: string) {
  await removeRecordings(userId);
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw new Error(`delete user: ${error.message}`);
  return json({ ok: true });
}

async function createForStudent(callerId: string, body: Record<string, unknown>) {
  const { data: caller } = await admin.from("accounts").select("is_admin").eq("user_id", callerId).maybeSingle();
  if (!caller?.is_admin) return json({ error: "Admins only." }, 403);

  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const months = Number(body.months ?? 0);
  const maxDevices = Number(body.maxDevices ?? 2);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid email." }, 400);
  if (password.length < 8) return json({ error: "The password needs at least 8 characters." }, 400);
  if (!Number.isInteger(months) || months < 0 || months > 24) return json({ error: "Months must be 0 to 24." }, 400);
  if (maxDevices !== 1 && maxDevices !== 2) return json({ error: "Devices must be 1 or 2." }, 400);

  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) {
    return json({ error: /already/i.test(error?.message ?? "") ? "An account with this email already exists." : `Could not create the account: ${error?.message}` }, 400);
  }
  // The trigger on auth.users has created the accounts row; set the period and the device limit.
  const accessUntil = months ? new Date(new Date().setMonth(new Date().getMonth() + months)).toISOString() : null;
  const { error: upError } = await admin.from("accounts").update({ access_until: accessUntil, max_devices: maxDevices }).eq("user_id", data.user.id);
  if (upError) return json({ error: `Account created, but access was not set: ${upError.message}` }, 500);
  return json({ ok: true, userId: data.user.id, accessUntil });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth } = await admin.auth.getUser(token);
  if (!auth?.user) return json({ error: "Sign in first." }, 401);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Expected a JSON body." }, 400);
  }

  try {
    if (body.action === "delete") return await deleteSelf(auth.user.id);
    if (body.action === "create") return await createForStudent(auth.user.id, body);
    return json({ error: "Unknown action." }, 400);
  } catch (e) {
    console.error("account action failed", body.action, auth.user.id, e);
    return json({ error: "The action failed. Nothing was deleted if the account is still there; try again." }, 500);
  }
});
