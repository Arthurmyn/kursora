"use client";

import { Materials } from "@/components/tests/materials";
import { SectionPage } from "@/components/tests/section-page";

export default function WritingPage() {
  return (
    <>
      <SectionPage section="writing" />
      <Materials section="writing" />
    </>
  );
}
