"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { useT } from "@/lib/i18n/client";
import { LanguageSwitch } from "@/components/landing/language-switch";

const SLIDE_MS = 6000;

/** Rotating taglines with dots on the blue panel. Stays on the first one when motion is reduced. */
function Slides() {
  const t = useT().auth;
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % t.slides.length), SLIDE_MS);
    return () => window.clearInterval(id);
  }, [t.slides.length, index]);

  const slide = t.slides[index];
  return (
    <div>
      <div key={index} className="animate-[auth-slide_0.5s_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none" aria-live="polite">
        <p className="max-w-[18ch] text-[30px] font-medium leading-[1.12] tracking-[-0.03em] text-balance">{slide.title}</p>
        <p className="mt-3 max-w-[34ch] text-[15px] leading-relaxed text-white/75">{slide.text}</p>
      </div>
      <div className="mt-6 flex gap-2">
        {t.slides.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={t.slide(i + 1)}
            aria-current={i === index}
            onClick={() => setIndex(i)}
            className={`h-1.5 rounded-full transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${i === index ? "w-8 bg-white" : "w-4 bg-white/40 hover:bg-white/60"}`}
          />
        ))}
      </div>
    </div>
  );
}

/** Example result cards floating on the panel, echoing the landing page. Decoration only. */
function PanelCards() {
  const t = useT().chips;
  return (
    <div aria-hidden="true" className="pointer-events-none relative mx-auto my-8 h-[190px] w-full max-w-[340px]">
      <div className="absolute left-0 top-2 w-[170px] animate-[auth-float_7s_ease-in-out_infinite] motion-reduce:animate-none rounded-2xl bg-white/95 p-4 text-fg shadow-[0_24px_48px_-24px_rgb(10_14_80/0.6)]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-subtle">{t.listening}</p>
        <p className="mt-1.5 flex items-baseline gap-1.5"><span className="num text-[26px] font-semibold leading-none tracking-[-0.03em]">8.0</span><span className="text-xs text-muted">{t.band}</span></p>
        <span className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-accent-soft"><span className="block h-full w-[90%] rounded-full bg-accent" /></span>
      </div>
      <div className="absolute right-0 top-[86px] flex animate-[auth-float_7s_ease-in-out_-3s_infinite] motion-reduce:animate-none items-center gap-3 rounded-2xl bg-white/95 p-4 text-fg shadow-[0_24px_48px_-24px_rgb(10_14_80/0.6)]">
        <svg viewBox="0 0 44 44" className="size-11 -rotate-90">
          <circle cx="22" cy="22" r="18" fill="none" strokeWidth="5" className="stroke-accent-soft" />
          <circle cx="22" cy="22" r="18" fill="none" strokeWidth="5" strokeLinecap="round" pathLength="9" strokeDasharray="7.5 9" className="stroke-accent" />
        </svg>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-subtle">{t.overall}</p>
          <p className="num text-[26px] font-semibold leading-none tracking-[-0.03em]">7.5</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Two-panel card for sign-in and sign-up: a blue panel with the logo and taglines on the left,
 * the form on the right. On phones the panel shrinks to a header strip above the form.
 */
export function AuthSplit({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) {
  const t = useT().auth;
  return (
    <main className="grid min-h-dvh place-items-center bg-shell p-3 sm:p-6">
      <div className="grid w-full max-w-[1120px] overflow-hidden rounded-[28px] bg-surface p-2.5 shadow-[0_1px_2px_rgb(15_16_19/0.04),0_30px_80px_-40px_rgb(15_16_19/0.35)] md:min-h-[700px] md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <aside className="relative flex flex-col justify-between overflow-hidden rounded-[22px] bg-[radial-gradient(70%_60%_at_100%_0%,rgb(255_255_255/0.22)_0%,transparent_60%),radial-gradient(60%_60%_at_0%_100%,rgb(122_132_255/0.6)_0%,transparent_70%),linear-gradient(150deg,#3745ff_0%,#1d25b5_100%)] p-6 text-white sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="inline-flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.02em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              {/* eslint-disable-next-line @next/next/no-img-element -- a 16 KB static mark, no optimisation needed */}
              <img src="/kursora-mark.png" alt="" width={32} height={32} className="rounded-[9px] ring-1 ring-white/30" />
              Kursora
            </Link>
            <Link href="/" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-4 text-[13px] font-medium backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              {t.back}<ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="hidden md:block">
            <PanelCards />
            <Slides />
          </div>
        </aside>

        <section className="flex flex-col px-4 pb-8 pt-5 sm:px-10 md:px-14 md:py-10">
          <div className="flex justify-end"><LanguageSwitch /></div>
          <div className="mx-auto my-auto w-full max-w-[460px] pt-6 md:pt-0">
            <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[40px]">{title}</h1>
            {lead && <p className="mt-3 text-[15px] text-muted">{lead}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </section>
      </div>
    </main>
  );
}

/** Taller, filled inputs used in the two-panel forms. */
// `cn` does not merge Tailwind classes, so the overrides of the base input are marked important.
export const splitInput = "h-12! rounded-xl! border-transparent! bg-surface-2! px-4! text-[15px]! hover:border-line-strong! focus:border-accent! focus:bg-surface!";
