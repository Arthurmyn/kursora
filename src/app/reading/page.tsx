"use client";

import { Materials } from "@/components/tests/materials";
import { SectionPage } from "@/components/tests/section-page";

export default function ReadingPage() {
  return (
    <>
      <SectionPage section="reading" />
      <Materials section="reading" />
    </>
  );
}
