import type { Metadata } from "next";
import { Check } from "lucide-react";
import { LandingFrame } from "@/components/landing/landing-frame";
import { LANDING_CTA, LANDING_NAV } from "@/components/landing/links";
import { PaymentSteps, PlanCards } from "@/components/access/payment";
import { MAX_DEVICES } from "@/lib/site";
import "../landing.css";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Kursora plans: 1, 3 or 12 months of full access to the IELTS trainer, paid by Kaspi transfer.",
};

const INCLUDED = [
  "Your own vocabulary with spaced repetition, flashcards and sentence practice",
  "Listening, Reading and Writing tests, full mock tests and Listening drills",
  "Speaking practice with recordings, transcription and pace, filler and pause stats",
  "A weekly study plan and Telegram reminders",
  `Progress synced on up to ${MAX_DEVICES} devices`,
];

export default function PricingPage() {
  return (
    <LandingFrame nav={LANDING_NAV} cta={LANDING_CTA} scroll>
      <main id="top" className="mx-auto w-full max-w-4xl px-5 pb-16 pt-8">
        <h1 className="text-center text-[40px] font-medium leading-tight tracking-[-0.04em] max-sm:text-[32px]">Choose your plan</h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-[15px] text-muted">Every plan opens the whole platform. Pay once for the period you need; nothing renews by itself.</p>

        <div className="mt-8"><PlanCards /></div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl border border-line bg-surface p-6">
            <h2 className="text-[17px] font-semibold">What you get</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {INCLUDED.map((t) => (
                <li key={t} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-accent" />{t}</li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl border border-line bg-surface p-6">
            <h2 className="text-[17px] font-semibold">How to pay</h2>
            <p className="mt-2 text-sm text-muted">First <a href="/signup" className="font-medium text-accent-ink underline">create an account</a>, then:</p>
            <div className="mt-3"><PaymentSteps /></div>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href="/signup" className="btn btn-solid">Create an account</a>
          <a href="/signin" className="btn btn-ghost">I already have one</a>
        </div>
      </main>
    </LandingFrame>
  );
}
