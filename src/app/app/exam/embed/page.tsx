"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { EmbedRunner } from "@/components/exam/embed-runner";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { findAnyTest } from "@/lib/tests/registry";
import { isEmbedded } from "@/lib/tests/types";

export default function EmbedPage() {
  const router = useRouter();
  const test = findAnyTest(useSearchParams().get("test"));

  if (!test || !isEmbedded(test)) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <EmptyState title="Test not found" description="This test is not in your app." actions={<LinkButton href="/app/reading" variant="primary">Back</LinkButton>} />
      </div>
    );
  }
  return <EmbedRunner key={test.id} test={test} onExit={() => router.push(test.section === "mock" ? "/app/mock" : `/${test.section}`)} />;
}
