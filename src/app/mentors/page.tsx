import type { Metadata } from "next";
import { LandingFrame } from "@/components/landing/landing-frame";
import { MentorCatalogue } from "@/components/mentors/mentor-catalogue";
import { getLocale } from "@/lib/i18n/server";
import { messages } from "@/lib/i18n/messages";
import "../landing.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = messages[await getLocale()].mentors;
  return { title: t.metaTitle, description: t.sub };
}

export default async function MentorsPage() {
  const locale = await getLocale();
  const t = messages[locale].mentors;
  return (
    <div lang={locale}>
      <LandingFrame locale={locale} scroll>
        <main id="top" className="mx-auto w-full max-w-6xl px-5 pb-16 pt-8">
          <h1 className="text-[40px] font-medium leading-tight tracking-[-0.04em] max-sm:text-[32px]">{t.title}</h1>
          <p className="mt-3 max-w-2xl text-[15px] text-muted">{t.sub}</p>
          <MentorCatalogue />
        </main>
      </LandingFrame>
    </div>
  );
}
