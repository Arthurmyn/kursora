"use client";

import { useSyncExternalStore } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/cn";

interface ToastItem { id: number; message: string; tone: "success" | "error" }
let toasts: ToastItem[] = [];
let seq = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());

export function toast(message: string, tone: ToastItem["tone"] = "success") {
  const id = ++seq;
  toasts = [...toasts, { id, message, tone }];
  emit();
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  }, tone === "error" ? 6000 : 3200);
}

const EMPTY: ToastItem[] = [];

export function Toaster() {
  const list = useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => toasts,
    () => EMPTY,
  );
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6" role="status" aria-live="polite">
      {list.map((t) => (
        <div
          key={t.id}
          className={cn(
            "rise pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl border bg-surface px-4 py-2.5 text-sm shadow-card",
            t.tone === "error" ? "border-danger/40" : "border-line",
          )}
        >
          {t.tone === "error" ? <AlertCircle className="size-4 shrink-0 text-danger" /> : <CheckCircle2 className="size-4 shrink-0 text-accent" />}
          {t.message}
        </div>
      ))}
    </div>
  );
}
