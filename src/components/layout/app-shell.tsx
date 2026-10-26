"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { AlertCircle, Ellipsis, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/cn";
import { dueItems } from "@/lib/stats";
import { actions, useApp } from "@/hooks/use-app";
import { Dialog } from "@/components/ui/dialog";
import { PageSkeleton } from "@/components/ui/misc";
import { Toaster } from "@/components/ui/toast";
import { NAV } from "./nav";

function useResolvedTheme(theme: "system" | "light" | "dark") {
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && mq.matches);
      document.documentElement.dataset.theme = dark ? "dark" : "light";
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);
}

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

export function AppShell({ children }: { children: ReactNode }) {
  const app = useApp();
  const path = usePathname();
  const [more, setMore] = useState(false);
  useResolvedTheme(app.settings.theme);

  const due = app.ready ? dueItems(app).length : 0;
  const toggleTheme = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    actions.updateSettings({ theme: dark ? "light" : "dark" });
  };

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[248px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line px-4 py-6 md:flex">
        <Link href="/" className="mb-8 flex items-baseline gap-2 px-3">
          <span className="font-serif text-2xl font-semibold tracking-tight">Lexis</span>
          <span className="text-xs text-subtle">IELTS vocabulary</span>
        </Link>
        <nav className="flex flex-1 flex-col gap-0.5" aria-label="Main">
          {NAV.map((n) => {
            const active = isActive(path, n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                  active ? "bg-accent-soft text-accent-ink" : "text-muted hover:bg-surface-2 hover:text-fg",
                )}
              >
                <n.icon className="size-[18px]" strokeWidth={1.75} />
                <span className="flex-1">{n.label}</span>
                {n.href === "/review" && due > 0 && (
                  <span className="num rounded-full bg-accent px-2 text-xs font-semibold leading-5 text-accent-fg">{due}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center justify-between gap-2 px-3 pt-4 text-xs text-subtle">
          <span>Saved in this browser only</span>
          <button onClick={toggleTheme} className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Toggle light and dark theme">
            <Sun className="hidden size-4 [[data-theme=dark]_&]:block" />
            <Moon className="size-4 [[data-theme=dark]_&]:hidden" />
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Mobile top bar */}
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-bg/90 px-4 backdrop-blur md:hidden">
          <Link href="/" className="font-serif text-xl font-semibold">Lexis</Link>
          <button onClick={toggleTheme} className="rounded-lg p-2 text-muted" aria-label="Toggle light and dark theme">
            <Sun className="hidden size-5 [[data-theme=dark]_&]:block" />
            <Moon className="size-5 [[data-theme=dark]_&]:hidden" />
          </button>
        </div>

        <main className="mx-auto w-full max-w-[1040px] px-4 pb-28 pt-6 sm:px-8 md:pb-16 md:pt-12">
          {app.storageError && (
            <div role="alert" className="mb-6 flex items-start gap-3 rounded-xl border border-danger/40 bg-danger-soft px-4 py-3 text-sm text-danger">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p>{app.storageError}</p>
            </div>
          )}
          <Suspense fallback={<PageSkeleton />}>{app.ready ? children : <PageSkeleton />}</Suspense>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Main">
        {NAV.filter((n) => n.primary).map((n) => {
          const active = isActive(path, n.href);
          return (
            <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={cn("relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium", active ? "text-accent-ink" : "text-muted")}>
              <n.icon className="size-5" strokeWidth={active ? 2.1 : 1.75} />
              {n.label}
              {n.href === "/review" && due > 0 && <span className="num absolute right-[22%] top-1.5 rounded-full bg-accent px-1.5 text-[10px] font-semibold leading-4 text-accent-fg">{due}</span>}
            </Link>
          );
        })}
        <button onClick={() => setMore(true)} className="flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium text-muted" aria-label="More pages">
          <Ellipsis className="size-5" strokeWidth={1.75} />
          More
        </button>
      </nav>
      <Dialog open={more} onClose={() => setMore(false)} title="More">
        <div className="grid gap-1 pb-2">
          {NAV.filter((n) => !n.primary).map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setMore(false)} className="flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] font-medium hover:bg-surface-2">
              <n.icon className="size-5 text-muted" strokeWidth={1.75} />
              {n.label}
            </Link>
          ))}
        </div>
      </Dialog>
      <Toaster />
    </div>
  );
}
