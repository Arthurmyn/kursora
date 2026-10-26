import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { STATUS_LABEL, TYPE_LABEL } from "@/lib/constants";
import type { Status, VocabType } from "@/lib/types";

export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "accent" | "warn" | "danger"; className?: string }) {
  const tones = {
    neutral: "bg-surface-2 text-muted",
    accent: "bg-accent-soft text-accent-ink",
    warn: "bg-warn-soft text-warn",
    danger: "bg-danger-soft text-danger",
  };
  return (
    <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}

const dot: Record<Status, string> = {
  new: "bg-subtle/50",
  learning: "bg-warn",
  review: "bg-accent",
  mastered: "bg-accent ring-2 ring-accent/30",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] text-muted">
      <span className={cn("size-2 rounded-full", dot[status])} aria-hidden />
      {STATUS_LABEL[status]}
    </span>
  );
}

export const TypeBadge = ({ type }: { type: VocabType }) => <Badge>{TYPE_LABEL[type]}</Badge>;
