import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LandingFrame } from "@/components/landing/landing-frame";
import { LessonRequestForm } from "@/components/mentors/lesson-request-form";
import { getLocale } from "@/lib/i18n/server";
import { messages } from "@/lib/i18n/messages";
import { findMentor } from "@/lib/mentors";
import "../../../landing.css";

export async function generateMetadata({ params }: PageProps<"/mentors/[slug]/request">): Promise<Metadata> {
  const mentor = findMentor((await params).slug);
  if (!mentor) return {};
  return { title: messages[await getLocale()].mentors.form.title(mentor.name), robots: { index: false } };
}

export default async function LessonRequestPage({ params }: PageProps<"/mentors/[slug]/request">) {
  const mentor = findMentor((await params).slug);
  if (!mentor) notFound();
  const locale = await getLocale();
  const t = messages[locale].mentors;

  return (
    <div lang={locale}>
      <LandingFrame locale={locale} scroll>
        <main id="top" className="mx-auto w-full max-w-3xl px-5 pb-16 pt-6">
          <Link href={`/mentors/${mentor.slug}`} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
            <ArrowLeft className="size-4" aria-hidden="true" />{mentor.name}
          </Link>
          <h1 className="mt-6 text-[32px] font-medium leading-tight tracking-[-0.03em]">{t.form.title(mentor.name)}</h1>
          <p className="mt-2 text-[15px] text-muted">{t.form.lead}</p>
          <div className="mt-8"><LessonRequestForm mentor={mentor} /></div>
        </main>
      </LandingFrame>
    </div>
  );
}
