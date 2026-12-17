/** Languages of the public pages (landing, pricing, sign-in) and the access screens. */
export const LOCALES = ["en", "kk", "ru"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
/** Holds the language the visitor picked. Readable by the server so pages render in it without a flash. */
export const LOCALE_COOKIE = "kursora-lang";

export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (LOCALES as readonly string[]).includes(v);

/** BCP 47 tags for `<html lang>` and for formatting dates. */
export const LOCALE_TAG: Record<Locale, string> = { en: "en-GB", kk: "kk-KZ", ru: "ru-RU" };
