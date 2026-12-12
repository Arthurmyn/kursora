"use client";

import { useSyncExternalStore } from "react";
import { PageHeader } from "@/components/ui/misc";
import { DrillRunner } from "@/components/listening/drill-runner";
import { canSpeak } from "@/lib/speech";

export default function ListeningTrainingPage() {
  const supported = useSyncExternalStore(() => () => {}, canSpeak, () => true);
  return (
    <>
      <PageHeader title="Listening drills" description="Train the details Section 1 tests: spelled names, numbers, phone numbers, prices, dates, times and postcodes." />
      {supported ? <DrillRunner /> : <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">This browser cannot read text aloud. Open Kursora in Chrome, Edge or Safari.</p>}
    </>
  );
}
