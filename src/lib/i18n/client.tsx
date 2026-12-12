"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { DEFAULT_LOCALE, LOCALE_COOKIE, LOCALE_TAG, isLocale, type Locale } from "./config";
import { messages } from "./messages";

const ServerLocale = createContext<Locale | null>(null);
const subs = new Set<() => void>();

function readCookie(): Locale | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`));
  return m && isLocale(m[1]) ? m[1] : null;
}

/**
 * Gives client components the language the server rendered with, so hydration matches. Pages that
 * render on the server (landing, pricing, sign-in) wrap their content in it; elsewhere (the access
 * screens inside /app, the cookie notice) the saved cookie is read after hydration.
 */
export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <ServerLocale.Provider value={locale}>{children}</ServerLocale.Provider>;
}

export function useLocale(): Locale {
  const server = useContext(ServerLocale) ?? DEFAULT_LOCALE;
  const locale = useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => readCookie() ?? server,
    () => server,
  );
  // <html lang> is rendered once by the root layout; keep it in step for screen readers and translators.
  useEffect(() => {
    document.documentElement.lang = LOCALE_TAG[locale].slice(0, 2);
  }, [locale]);
  return locale;
}

export function useT() {
  return messages[useLocale()];
}

/** Saves the choice for a year and re-renders every client component that reads the language. */
export function saveLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
  subs.forEach((s) => s());
}
