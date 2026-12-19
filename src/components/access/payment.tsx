"use client";

import { Check } from "lucide-react";
import { useT } from "@/lib/i18n/client";
import { PLANS, formatKzt, monthlyRateTotal, perDay } from "@/lib/site";

/**
 * The three plans. The longer ones show what the same period costs month by month (a real figure,
 * not an invented old price), and the 3-month plan is the recommended one.
 */
export function PlanCards() {
  const t = useT();
  const pl = t.plans;
  const included = t.pricingPage.included;
  const [month, quarter, year] = PLANS;
  return (
    <ul className="grid gap-5 lg:grid-cols-3">
      {PLANS.map((p) => {
        const full = monthlyRateTotal(p);
        const saved = full - p.priceKzt;
        const recommended = p.id === quarter.id;
        const note =
          p.id === month.id ? pl.loss(formatKzt(monthlyRateTotal(year)), formatKzt(monthlyRateTotal(year) - year.priceKzt))
          : recommended ? pl.step(formatKzt(quarter.priceKzt - month.priceKzt))
          : pl.best;
        return (
          <li key={p.id} data-reveal className={`relative flex flex-col rounded-[22px] border bg-surface shadow-[0_1px_2px_rgb(15_16_19/0.05)] ${recommended ? "border-fg/25 shadow-[0_28px_56px_-32px_rgb(15_16_19/0.45)]" : "border-line"}`}>
            {recommended && <p className="absolute -top-3.5 right-6 rounded-lg bg-fg px-2.5 py-1.5 text-[12.5px] font-semibold text-white">{pl.recommended}</p>}
            <div className="p-6 pb-7">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[18px] font-semibold tracking-[-0.01em]">{pl[p.id]}</h3>
                {saved > 0 && <p className="num rounded-full bg-accent/10 px-2.5 py-0.5 text-[12.5px] font-semibold text-accent-ink">−{Math.round((saved / full) * 100)}%</p>}
              </div>
              <p className="num mt-5 min-h-5 text-[13.5px] text-subtle">
                {saved > 0 && <><s>{formatKzt(full)}</s> {pl.monthlyRate}</>}
              </p>
              <p className="flex flex-wrap items-baseline gap-x-2.5">
                <span className="num text-[44px] font-semibold leading-[1.1] tracking-[-0.04em]">{formatKzt(p.priceKzt)}</span>
                <span className="text-[13.5px] text-muted">{pl.period[p.id]}</span>
              </p>
              <p className="num mt-1 text-[13.5px] text-muted">
                {pl.perDay(formatKzt(perDay(p)))}
                {saved > 0 && <> · <span className="font-medium text-[#1a7f4b]">{pl.save(formatKzt(saved))}</span></>}
              </p>
              <a
                href="/signup"
                className={`mt-6 flex h-12 items-center justify-center rounded-xl text-[15px] font-semibold transition-colors ${recommended ? "bg-fg text-white shadow-[0_10px_22px_-12px_rgb(15_16_19/0.7)] hover:bg-[#2a2c33]" : "bg-surface-2 text-fg hover:bg-line"}`}
              >
                {t.nav.start}
              </a>
            </div>
            <div className="flex-1 border-t border-line p-6">
              <p className="text-[13px] font-semibold uppercase tracking-[0.06em]">{pl.featuresTitle}</p>
              <p className={`num mt-1.5 text-[14px] ${p.id === month.id ? "text-muted" : "text-accent-ink"}`}>{note}</p>
              <ul className="mt-4 space-y-2.5">
                {included.map((item) => (
                  <li key={item} className="flex gap-3 text-[14.5px] text-muted">
                    <span className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-fg text-white"><Check className="size-3" strokeWidth={3} aria-hidden="true" /></span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** What takes the risk out of paying. Every line has to stay true: change it together with the product. */
export function PlanAssurances() {
  const t = useT().plans;
  const [tools, ...rest] = t.assurances;
  return (
    <ul className="flex flex-wrap justify-center gap-x-7 gap-y-2 text-sm text-muted">
      <li className="flex items-center gap-2"><Check className="size-4 text-accent" aria-hidden="true" /><a href="/tools" className="underline underline-offset-2 hover:text-fg">{tools}</a></li>
      {rest.map((item) => (
        <li key={item} className="flex items-center gap-2"><Check className="size-4 text-accent" aria-hidden="true" />{item}</li>
      ))}
    </ul>
  );
}
