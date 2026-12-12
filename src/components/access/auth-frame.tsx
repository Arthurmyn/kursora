"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useT } from "@/lib/i18n/client";

/** Centered card for password reset and the access screens that stand in for the platform. */
export function AuthFrame({ title, description, children, wide = false }: { title: string; description?: ReactNode; children: ReactNode; wide?: boolean }) {
  const t = useT().nav;
  return (
    <main className="grid min-h-dvh place-items-center bg-shell px-4 py-10">
      <div className={wide ? "w-full max-w-3xl" : "w-full max-w-md"}>
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em]">
          {/* eslint-disable-next-line @next/next/no-img-element -- a 16 KB static mark, no optimisation needed */}
          <img src="/kursora-mark.png" alt="" width={28} height={28} className="rounded-lg" />
          Kursora
        </Link>
        <section className="rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow)] sm:p-8">
          <h1 className="text-2xl font-semibold tracking-[-0.02em]">{title}</h1>
          {description && <div className="mt-2 text-sm text-muted">{description}</div>}
          <div className="mt-6">{children}</div>
        </section>
        <p className="mt-6 text-center text-xs text-subtle">
          <a href="/privacy" className="underline">{t.privacy}</a> · <a href="/pricing" className="underline">{t.pricing}</a>
        </p>
      </div>
    </main>
  );
}
