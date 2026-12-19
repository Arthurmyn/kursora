import { getClient } from "./client";
import type { Locale } from "@/lib/i18n/config";
import type { LessonFormat } from "@/lib/mentors";
import { PRIVACY_VERSION } from "@/lib/site";

export interface LessonRequest {
  mentor: string;
  name: string;
  email: string;
  phone: string;
  currentBand: number | null;
  targetBand: number;
  format: LessonFormat | "either";
  message: string;
  locale: Locale;
}

/**
 * - ok: stored; the admin reads requests in Supabase.
 * - unavailable: no backend in this build, or the request_lesson function is not installed yet.
 * - rate_limited / invalid: refused by the server checks.
 * - error: anything else (network, server).
 */
export type LessonRequestResult = "ok" | "unavailable" | "rate_limited" | "invalid" | "error";

/** Sends a lesson request to the request_lesson function (supabase/schema.sql). Works signed in or not. */
export async function requestLesson(r: LessonRequest): Promise<LessonRequestResult> {
  const db = getClient();
  if (!db) return "unavailable";
  try {
    const { error } = await db.rpc("request_lesson", {
      p_mentor: r.mentor,
      p_name: r.name,
      p_email: r.email,
      p_phone: r.phone,
      p_current: r.currentBand,
      p_target: r.targetBand,
      p_format: r.format,
      p_message: r.message,
      p_locale: r.locale,
      p_consent_version: PRIVACY_VERSION,
    });
    if (!error) return "ok";
    // PGRST202: the function does not exist in this database yet.
    if (error.code === "PGRST202" || error.code === "42883") return "unavailable";
    if (error.message.includes("rate_limited")) return "rate_limited";
    if (error.code === "22023") return "invalid";
    console.error("[lessons] request_lesson failed", error.code, error.message);
    return "error";
  } catch (e) {
    console.error("[lessons] request_lesson threw", e);
    return "error";
  }
}
