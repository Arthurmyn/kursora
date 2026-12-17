import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale } from "./config";

/**
 * The language to render a public page in: the visitor's saved choice, otherwise English.
 * English is the main language of the site; the browser language is deliberately not used.
 * Reading cookies makes the page render per request, which avoids a flash of the wrong language.
 */
export async function getLocale(): Promise<Locale> {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(saved) ? saved : DEFAULT_LOCALE;
}
