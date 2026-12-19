import type { Metadata } from "next";
import { LandingFrame } from "@/components/landing/landing-frame";
import { PlanAssurances, PlanCards } from "@/components/access/payment";
import { getLocale } from "@/lib/i18n/server";
import { messages } from "@/lib/i18n/messages";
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
        <main id="top" className="mx-auto w-full max-w-6xl px-5 pb-16 pt-8">
          <h1 className="text-center text-[40px] font-medium leading-tight tracking-[-0.04em] max-sm:text-[32px]">{t.title}</h1>
          <p className="mx-auto mt-3 max-w-xl text-center text-[15px] text-muted">{t.sub}</p>

          <div className="mt-8"><PlanCards /></div>
          <div className="mt-6"><PlanAssurances /></div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href="/signup" className="btn btn-solid">{t.create}</a>
            <a href="/signin" className="btn btn-ghost">{t.haveOne}</a>
          </div>
        </main>
      </LandingFrame>
    </div>
  );
}
