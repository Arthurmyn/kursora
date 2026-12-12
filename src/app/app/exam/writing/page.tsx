"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { WritingExam } from "@/components/exam/writing-exam";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { findTest } from "@/lib/tests/registry";
import { isWriting } from "@/lib/tests/types";

export default function WritingExamPage() {
  const router = useRouter();
  const test = findTest("writing", useSearchParams().get("test"));
  if (!test || !isWriting(test)) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <EmptyState title="Task not found" description="This writing task is not in your app." actions={<LinkButton href="/app/writing" variant="primary">Back to Writing</LinkButton>} />
      </div>
    );
  }
  return <WritingExam key={test.id} test={test} onExit={() => router.push("/app/writing")} />;
}
