/**
 * Cookies that let src/proxy.ts check access before serving a test or material file.
 * The session itself lives in localStorage, which file requests do not carry, so the access token
 * (already readable by this page's scripts) and the device id are copied here. SameSite=Strict keeps
 * other sites from sending them; the token expires with the session and is refreshed with it.
 */
export const CONTENT_TOKEN_COOKIE = "kursora-at";
export const CONTENT_DEVICE_COOKIE = "kursora-dev";

const attrs = (maxAge: number) => {
  const secure = typeof location !== "undefined" && location.protocol === "https:" ? "; Secure" : "";
  return `; Path=/; Max-Age=${maxAge}; SameSite=Strict${secure}`;
};

export function writeContentCookies(accessToken: string, deviceId: string, expiresAt?: number) {
  // Lives as long as the token (Supabase gives expires_at in seconds), at most an hour.
  const left = expiresAt ? Math.floor(expiresAt - Date.now() / 1000) : 3600;
  const maxAge = Math.max(60, Math.min(3600, left));
  document.cookie = `${CONTENT_TOKEN_COOKIE}=${accessToken}${attrs(maxAge)}`;
  document.cookie = `${CONTENT_DEVICE_COOKIE}=${deviceId}${attrs(maxAge)}`;
}

export function clearContentCookies() {
  document.cookie = `${CONTENT_TOKEN_COOKIE}=${attrs(0)}`;
  document.cookie = `${CONTENT_DEVICE_COOKIE}=${attrs(0)}`;
}
