"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Check, Globe } from "lucide-react";
import { LOCALES, type Locale } from "@/lib/i18n/config";
import { saveLocale, useLocale, useT } from "@/lib/i18n/client";
import { LOCALE_NAME } from "@/lib/i18n/messages";

/**
 * A globe button that opens the list of languages. Client text changes at once; the
 * server-rendered parts of the page are fetched again in the new language by `router.refresh()`.
 */
export function LanguageSwitch({ className = "" }: { className?: string }) {
  const locale = useLocale();
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      root.current?.querySelector<HTMLButtonElement>(".lang-menu__toggle")?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    root.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (l: Locale) => {
    setOpen(false);
    if (l === locale) return;
    saveLocale(l);
    start(() => router.refresh());
  };

  return (
    <div ref={root} className={`lang-menu ${className}`} aria-busy={pending}>
      <button
        type="button"
        className="lang-menu__toggle"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${t.langLabel}: ${LOCALE_NAME[locale]}`}
        onClick={() => setOpen((o) => !o)}
      >
        <Globe aria-hidden="true" />
        <span>{locale.toUpperCase()}</span>
      </button>
      {open && (
        <div id={menuId} role="menu" aria-label={t.langLabel} className="lang-menu__list">
          {LOCALES.map((l) => (
            <button key={l} type="button" role="menuitemradio" aria-checked={l === locale} lang={l} className="lang-menu__item" onClick={() => choose(l)}>
              {LOCALE_NAME[l]}
              {l === locale && <Check aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
