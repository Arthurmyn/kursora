"use client";

import Link from "next/link";
import type { PointerEvent, ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { useT } from "@/lib/i18n/client";
import { LanguageSwitch } from "@/components/landing/language-switch";
import { WordCheck } from "./word-check";

/** Lets the shapes on the blue panel drift towards the pointer (read as --mx / --my, from -1 to 1). */
function follow(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", (((e.clientX - box.left) / box.width) * 2 - 1).toFixed(3));
  e.currentTarget.style.setProperty("--my", (((e.clientY - box.top) / box.height) * 2 - 1).toFixed(3));
}

const shape = "pointer-events-none absolute transition-transform duration-500 ease-out";
const drift = (x: number, y: number) => ({ transform: `translate3d(calc(var(--mx, 0) * ${x}px), calc(var(--my, 0) * ${y}px), 0)` });

/**
 * Full-screen sign-in and sign-up: the form on the left, a blue panel with a small interactive word
 * quiz on the right. Below the large breakpoint only the form is shown.
 */
export function AuthSplit({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) {
  const t = useT();
  const a = t.auth;
  return (
    <main className="grid min-h-dvh bg-surface lg:grid-cols-2">
      <section className="flex min-h-dvh flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2.5 text-[18px] font-semibold tracking-[-0.02em]">
            {/* eslint-disable-next-line @next/next/no-img-element -- a 16 KB static mark, no optimisation needed */}
            <img src="/kursora-mark.png" alt="" width={34} height={34} className="rounded-[10px]" />
            Kursora
          </Link>
          <LanguageSwitch />
        </div>

        <div className="mx-auto my-auto w-full max-w-[440px] py-10">
          <h1 className="text-center text-[32px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[40px]">{title}</h1>
          {lead && <p className="mt-3 text-center text-[15px] text-muted">{lead}</p>}
          <div className="mt-8">{children}</div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-subtle">
          <p>© {new Date().getFullYear()} Kursora. {a.copyright}</p>
          <div className="flex gap-4">
            <Link href="/" className="inline-flex items-center gap-1 hover:text-fg"><ArrowLeft className="size-3.5" aria-hidden="true" />{a.back}</Link>
            <a href="/privacy" className="hover:text-fg">{t.nav.privacy}</a>
          </div>
        </footer>
      </section>

      <aside className="hidden p-3 lg:block">
        <div
          onPointerMove={follow}
          className="sticky top-3 flex h-[calc(100dvh-24px)] flex-col justify-center overflow-hidden rounded-[28px] bg-[linear-gradient(150deg,#3745ff_0%,#1d25b5_100%)] px-10 py-10 text-white xl:px-16"
        >
          <span aria-hidden="true" className={`${shape} -right-24 -top-28 size-[380px] rounded-full bg-white/10`} style={drift(-28, 22)} />
          <span aria-hidden="true" className={`${shape} -bottom-32 -left-24 size-[420px] rounded-full bg-[#7a84ff]/40 blur-2xl`} style={drift(34, -26)} />
          <span aria-hidden="true" className={`${shape} right-16 bottom-16 size-28 rotate-12 rounded-[28px] border border-white/20`} style={drift(-48, -36)} />

          <div className="relative mx-auto w-full max-w-[480px]">
            <h2 className="text-[34px] font-medium leading-[1.15] tracking-[-0.03em] text-balance xl:text-[40px]">{a.panelTitle}</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-white/75">{a.panelText}</p>
            <div className="mt-8"><WordCheck /></div>
          </div>
        </div>
      </aside>
    </main>
  );
}

/** Taller, filled inputs used in the two-panel forms. */
// `cn` does not merge Tailwind classes, so the overrides of the base input are marked important.
export const splitInput = "h-12! rounded-xl! border-transparent! bg-surface-2! px-4! text-[15px]! hover:border-line-strong! focus:border-accent! focus:bg-surface!";
