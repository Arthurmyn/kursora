/** Languages of the public pages (landing, pricing, sign-in) and the access screens. */
export const LOCALES = ["en", "kk", "ru"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
/** Holds the language the visitor picked. Readable by the server so pages render in it without a flash. */
export const LOCALE_COOKIE = "kursora-lang";

export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (LOCALES as readonly string[]).includes(v);

/** BCP 47 tags for `<html lang>` and for formatting dates. */
export const LOCALE_TAG: Record<Locale, string> = { en: "en-GB", kk: "kk-KZ", ru: "ru-RU" };

/** First supported language in an Accept-Language header, in the visitor's order of preference. */
export function pickLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const ranked = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().toLowerCase().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { base: tag.split("-")[0], q: q ? Number(q.slice(2)) || 0 : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { base } of ranked) {
    if (base === "kk" || base === "kz") return "kk";
    if (base === "ru") return "ru";
    if (base === "en") return "en";
  }
  return DEFAULT_LOCALE;
}
