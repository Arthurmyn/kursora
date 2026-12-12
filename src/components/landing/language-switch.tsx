"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LOCALES } from "@/lib/i18n/config";
import { saveLocale, useLocale, useT } from "@/lib/i18n/client";
import { LOCALE_NAME, LOCALE_SHORT } from "@/lib/i18n/messages";

/**
 * EN / ҚАЗ / РУС switch. Client text changes at once; the server-rendered parts of the page are
 * fetched again in the new language by `router.refresh()`.
 */
export function LanguageSwitch({ className = "", tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const locale = useLocale();
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <div role="group" aria-label={t.langLabel} className={`lang-switch lang-switch--${tone} ${className}`} aria-busy={pending}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          title={LOCALE_NAME[l]}
          aria-label={LOCALE_NAME[l]}
          aria-pressed={l === locale}
          className="lang-switch__btn"
          onClick={() => {
            if (l === locale) return;
            saveLocale(l);
            start(() => router.refresh());
          }}
        >
          {LOCALE_SHORT[l]}
        </button>
      ))}
    </div>
  );
}
