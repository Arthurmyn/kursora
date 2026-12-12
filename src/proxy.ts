import { NextResponse, type NextRequest } from "next/server";
import { CONTENT_DEVICE_COOKIE, CONTENT_TOKEN_COOKIE } from "@/lib/cloud/content-cookie";

/**
 * Guards the paid files in public/ (tests, materials, speaking guides, writing task images).
 * Proxy runs before public files are served, so a direct link without access gets a 401 page.
 *
 * The browser keeps its Supabase session in localStorage, which requests for files do not carry,
 * so the app copies the access token and the device id into two cookies (src/lib/cloud/content-cookie.ts).
 * Supabase checks the token itself and answers content_access(): access not ended and a registered device.
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const ALLOW_MS = 60_000;
const DENY_MS = 5_000;
const MAX_ENTRIES = 2_000;
/** Recent answers per token and device, so opening a test does not wait for Supabase every time. */
const cache = new Map<string, { ok: boolean; until: number }>();

async function hasAccess(token: string, device: string): Promise<boolean> {
  const key = `${device}:${token}`;
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return hit.ok;

  let ok = false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/content_access`, {
      method: "POST",
      headers: { apikey: ANON_KEY!, authorization: `Bearer ${token}`, "x-device-id": device, "content-type": "application/json" },
      body: "{}",
      cache: "no-store",
    });
    // An expired or forged token is answered with 401 by Supabase: no access.
    ok = res.ok && (await res.json()) === true;
  } catch (e) {
    // Supabase unreachable: refuse, and do not remember the answer for long.
    console.error("content access check failed", e);
  }

  if (cache.size >= MAX_ENTRIES) cache.clear();
  cache.set(key, { ok, until: Date.now() + (ok ? ALLOW_MS : DENY_MS) });
  return ok;
}

const deniedPage = (signedIn: boolean) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Kursora</title></head>
<body style="font:15px/1.5 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#f4f4f1;color:#0f1013">
<main style="max-width:420px;padding:24px;text-align:center"><h1 style="font-size:20px">${signedIn ? "Your access is not active" : "Sign in to open this"}</h1>
<p style="color:#5b636e">${signedIn ? "This material is part of the Kursora platform. Renew your access, or reload the platform page on this device." : "Tests and materials are available to Kursora students."}</p>
<p><a href="/${signedIn ? "app" : "signin"}" target="_top" style="color:#2531d6">${signedIn ? "Open Kursora" : "Sign in"}</a></p></main></body></html>`;

export async function proxy(request: NextRequest) {
  // Built without Supabase (local work): there are no accounts to check.
  if (!SUPABASE_URL || !ANON_KEY) return NextResponse.next();

  const token = request.cookies.get(CONTENT_TOKEN_COOKIE)?.value;
  const device = request.cookies.get(CONTENT_DEVICE_COOKIE)?.value;
  if (!token || !device || !(await hasAccess(token, device))) {
    return new NextResponse(deniedPage(!!token), {
      status: token ? 403 : 401,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    });
  }

  const res = NextResponse.next();
  // Only this browser may keep a copy; shared caches must not hand it to someone else.
  res.headers.set("cache-control", "private, max-age=3600");
  return res;
}

export const config = {
  matcher: ["/tests/:path*", "/materials/:path*", "/speaking-guides/:path*", "/writing/:path*"],
};
