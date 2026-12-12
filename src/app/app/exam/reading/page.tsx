"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { ReadingExam } from "@/components/exam/reading-exam";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { findTest } from "@/lib/tests/registry";
import { isReading } from "@/lib/tests/types";

export default function ReadingExamPage() {
  const router = useRouter();
  const id = useSearchParams().get("test");
  const test = findTest("reading", id);

  if (!test || !isReading(test)) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <EmptyState title="Test not found" description="This test does not exist in your app." actions={<LinkButton href="/app/reading" variant="primary">Back to Reading</LinkButton>} />
      </div>
    );
  }
  return <ReadingExam key={test.id} test={test} onExit={() => router.push("/app/reading")} />;
}
