"use client";

import { useT } from "@/lib/i18n/client";
import { MAX_DEVICES, PLANS, SITE, formatKzt, perDay } from "@/lib/site";

/** The three plans as compact cards. Used on the landing, /pricing and the "choose a plan" screen. */
export function PlanCards({ compact = false }: { compact?: boolean }) {
  const t = useT().plans;
  return (
    <ul className={compact ? "grid gap-3 sm:grid-cols-3" : "grid gap-4 md:grid-cols-3"}>
      {PLANS.map((p) => (
        <li key={p.id} className={`flex flex-col rounded-2xl border bg-surface p-5 ${p.best ? "border-accent" : "border-line"}`}>
          <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">{t[p.id]}</p>
          <p className="num mt-2 text-2xl font-semibold tracking-[-0.02em]">{formatKzt(p.priceKzt)}</p>
          <p className="num mt-1 text-sm text-muted">{t.perDay(formatKzt(perDay(p)))}</p>
          {p.best && <p className="mt-3 text-[13px] font-medium text-accent-ink">{t.best}</p>}
        </li>
      ))}
    </ul>
  );
}

const linkClass = "font-medium text-accent-ink underline";

/** How to pay while there is no online checkout: a Kaspi transfer, then a message with the receipt. */
export function PaymentSteps({ email }: { email?: string | null }) {
  const t = useT().pay;
  const tg = SITE.telegram ? `https://t.me/${SITE.telegram}` : null;
  const phone = SITE.kaspiPhone ? (
    <><strong className="num text-fg">{SITE.kaspiPhone}</strong>{SITE.kaspiRecipient && <> ({SITE.kaspiRecipient})</>}</>
  ) : null;
  const where = (
    <>
      {tg ? t.telegram(<a className={linkClass} href={tg} target="_blank" rel="noreferrer">@{SITE.telegram}</a>) : null}
      {SITE.contactEmail ? t.mail(<a className={linkClass} href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>, Boolean(tg)) : null}
    </>
  );
  return (
    <ol className="list-decimal space-y-2 pl-5 text-sm text-muted marker:text-subtle">
      <li>{t.step1(phone ? t.to(phone) : null)}</li>
      <li>{t.step2(where, email ? <> (<strong className="text-fg">{email}</strong>)</> : null)}</li>
      <li>{t.step3(MAX_DEVICES)}</li>
    </ol>
  );
}
