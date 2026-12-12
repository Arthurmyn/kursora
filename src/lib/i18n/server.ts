import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, isLocale, pickLocale, type Locale } from "./config";

/**
 * The language to render a public page in: the visitor's saved choice, else their browser's language.
 * Reading cookies makes the page render per request, which these pages need anyway to avoid a flash.
 */
export async function getLocale(): Promise<Locale> {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(saved)) return saved;
  return pickLocale((await headers()).get("accept-language"));
}
