import type { Metadata } from "next";
import { Check } from "lucide-react";
import { LandingFrame } from "@/components/landing/landing-frame";
import { PaymentSteps, PlanCards } from "@/components/access/payment";
import { getLocale } from "@/lib/i18n/server";
import { messages } from "@/lib/i18n/messages";
import { MAX_DEVICES } from "@/lib/site";
import "../landing.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = messages[await getLocale()].pricingPage;
  return { title: t.metaTitle, description: t.metaDescription };
}

export default async function PricingPage() {
  const locale = await getLocale();
  const t = messages[locale].pricingPage;
  return (
    <div lang={locale}>
      <LandingFrame locale={locale} scroll>
        <main id="top" className="mx-auto w-full max-w-4xl px-5 pb-16 pt-8">
          <h1 className="text-center text-[40px] font-medium leading-tight tracking-[-0.04em] max-sm:text-[32px]">{t.title}</h1>
          <p className="mx-auto mt-3 max-w-xl text-center text-[15px] text-muted">{t.sub}</p>

          <div className="mt-8"><PlanCards /></div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <section className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="text-[17px] font-semibold">{t.includedTitle}</h2>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                {t.included(MAX_DEVICES).map((item) => (
                  <li key={item} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-accent" />{item}</li>
                ))}
              </ul>
            </section>
            <section className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="text-[17px] font-semibold">{t.payTitle}</h2>
              <p className="mt-2 text-sm text-muted">{t.payFirst(<a href="/signup" className="font-medium text-accent-ink underline">{t.payFirstLink}</a>)}</p>
              <div className="mt-3"><PaymentSteps /></div>
            </section>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href="/signup" className="btn btn-solid">{t.create}</a>
            <a href="/signin" className="btn btn-ghost">{t.haveOne}</a>
          </div>
        </main>
      </LandingFrame>
    </div>
  );
}
