"use client";

import { Headphones } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { SectionPage } from "@/components/tests/section-page";

export default function ListeningPage() {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-5 py-4">
        <p className="text-sm text-muted"><strong className="text-fg">Warm up first:</strong> spelling, numbers, dates and phone numbers in short drills.</p>
        <LinkButton href="/app/listening/training"><Headphones className="size-4" />Listening drills</LinkButton>
      </div>
      <SectionPage section="listening" />
    </>
  );
}
