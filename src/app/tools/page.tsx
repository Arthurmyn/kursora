import type { Metadata } from "next";
import { LandingFrame } from "@/components/landing/landing-frame";
import { IeltsTools } from "@/components/landing/ielts-tools";
import { getLocale } from "@/lib/i18n/server";
import { messages } from "@/lib/i18n/messages";
import "../landing.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = messages[await getLocale()];
  return { title: t.nav.tools, description: t.tools.sub };
}

export default async function ToolsPage() {
  const locale = await getLocale();
  return (
    <div lang={locale}>
      <LandingFrame locale={locale} scroll>
        <main id="top">
          <IeltsTools />
        </main>
      </LandingFrame>
    </div>
  );
}
