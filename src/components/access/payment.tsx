import { PLANS, SITE, formatKzt, perDay } from "@/lib/site";

/** The three plans as compact cards. Used on /pricing and on the "access not active" screen. */
export function PlanCards({ compact = false }: { compact?: boolean }) {
  return (
    <ul className={compact ? "grid gap-3 sm:grid-cols-3" : "grid gap-4 md:grid-cols-3"}>
      {PLANS.map((p) => (
        <li key={p.id} className="flex flex-col rounded-2xl border border-line bg-surface p-5">
          <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">{p.label}</p>
          <p className="num mt-2 text-2xl font-semibold tracking-[-0.02em]">{formatKzt(p.priceKzt)}</p>
          <p className="num mt-1 text-sm text-muted">≈ {formatKzt(perDay(p))} a day</p>
          {p.note && <p className="mt-3 text-[13px] font-medium text-accent-ink">{p.note}</p>}
        </li>
      ))}
    </ul>
  );
}

/** How to pay while there is no online checkout: a Kaspi transfer, then a message with the receipt. */
export function PaymentSteps({ email }: { email?: string | null }) {
  const tg = SITE.telegram ? `https://t.me/${SITE.telegram}` : null;
  return (
    <ol className="list-decimal space-y-2 pl-5 text-sm text-muted marker:text-subtle">
      <li>
        Send the price of the plan by Kaspi transfer
        {SITE.kaspiPhone ? (
          <> to <strong className="num text-fg">{SITE.kaspiPhone}</strong>{SITE.kaspiRecipient && <> ({SITE.kaspiRecipient})</>}</>
        ) : null}
        .
      </li>
      <li>
        Send the receipt
        {tg ? <> to <a className="font-medium text-accent-ink underline" href={tg} target="_blank" rel="noreferrer">@{SITE.telegram}</a> on Telegram</> : null}
        {SITE.contactEmail ? <>{tg ? " or" : ""} to <a className="font-medium text-accent-ink underline" href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a></> : null}
        , with the email of your Kursora account{email ? <> (<strong className="text-fg">{email}</strong>)</> : null}.
      </li>
      <li>We turn your access on, usually the same day. Access works on up to 2 devices.</li>
    </ol>
  );
}
