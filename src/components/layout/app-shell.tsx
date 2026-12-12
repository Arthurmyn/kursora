"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { AlertCircle, Bell, Ellipsis, Flame, PanelLeft, Settings as SettingsIcon, Moon, UserRound, Sun } from "lucide-react";
import { cn } from "@/lib/cn";
import { dueItems, streaks } from "@/lib/stats";
import { actions, useApp } from "@/hooks/use-app";
import { startCloud } from "@/lib/cloud/sync";
import { Dialog } from "@/components/ui/dialog";
import { PageSkeleton } from "@/components/ui/misc";
import { Toaster } from "@/components/ui/toast";
import { APP_HOME, NAV, NAV_GROUPS, PROFILE_NAV } from "./nav";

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

// Sidebar collapsed state: a per-viewer convenience, kept in localStorage.
const SB_KEY = "kursora:ui:sidebar";
const sbSubs = new Set<() => void>();
const readCollapsed = () => {
  try {
    return window.localStorage.getItem(SB_KEY) === "1";
  } catch {
    return false;
  }
};
function useCollapsed() {
  const value = useSyncExternalStore(
    (cb) => {
      sbSubs.add(cb);
      return () => sbSubs.delete(cb);
    },
    readCollapsed,
    () => false,
  );
  const toggle = () => {
    try {
      window.localStorage.setItem(SB_KEY, value ? "0" : "1");
    } catch {
      /* not persisted */
    }
    sbSubs.forEach((s) => s());
  };
  return [value, toggle] as const;
}

// The most specific nav entry wins, so /listening/training does not also light up /listening.
const isActive = (path: string, href: string) => {
  if (href === APP_HOME) return path === APP_HOME;
  if (!path.startsWith(href)) return false;
  return !NAV.some((n) => n.href.length > href.length && n.href.startsWith(href) && path.startsWith(n.href));
};

function crumbs(path: string): string[] {
  if (path === APP_HOME) return ["Home"];
  if (path === "/app/library/import") return ["Library", "Import"];
  if (path === "/app/profile/level-check") return ["Profile", "Level check"];
  if (path === "/app/admin") return ["Settings", "Accounts"];
  const hit = NAV.find((n) => n.href !== APP_HOME && path.startsWith(n.href));
  return [hit?.label ?? "Kursora"];
}

export function AppShell({ children }: { children: ReactNode }) {
  const app = useApp();
  const path = usePathname();
  const [more, setMore] = useState(false);
  const [collapsed, toggleCollapsed] = useCollapsed();
  useResolvedTheme(app.settings.theme);
  useEffect(() => {
    startCloud();
  }, []);

  const due = app.ready ? dueItems(app).length : 0;
  const streak = app.ready ? streaks(app.activity).current : 0;
  const toggleTheme = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    actions.updateSettings({ theme: dark ? "light" : "dark" });
  };
  const trail = crumbs(path);

  // The exam is a full-screen experience outside the app chrome.
  if (path.startsWith("/app/exam")) {
    return (
      <>
        <Suspense fallback={<PageSkeleton />}>{app.ready ? children : <PageSkeleton />}</Suspense>
        <Toaster />
      </>
    );
  }

  return (
    <div className="min-h-dvh bg-shell md:flex md:gap-3 md:p-3">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-3 hidden h-[calc(100dvh-1.5rem)] shrink-0 flex-col py-3 transition-[width] duration-300 ease-[var(--ease-out-expo)] md:flex",
          collapsed ? "w-[64px] px-1.5" : "w-[232px] px-3",
        )}
      >
        <div className={cn("mb-6 flex items-center", collapsed ? "flex-col gap-3" : "justify-between px-2")}>
          <Link href={APP_HOME} className="flex items-center gap-2.5" aria-label="Kursora home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/kursora-mark.png" alt="" width={32} height={32} className="size-8 shrink-0 rounded-[9px]" />
            {!collapsed && <span className="text-[19px] font-semibold tracking-[-0.03em]">Kursora</span>}
          </Link>
          <button onClick={toggleCollapsed} className="rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            <PanelLeft className="size-[18px]" strokeWidth={1.75} />
          </button>
        </div>
        <nav className="flex flex-1 flex-col gap-5 overflow-y-auto" aria-label="Main">
          {NAV_GROUPS.map((g) => (
            <div key={g.label}>
              {!collapsed && <p className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-[0.1em] text-subtle">{g.label}</p>}
              <div className="flex flex-col gap-0.5">
                {g.items.map((n) => {
                  const active = isActive(path, n.href);
                  return (
                    <Link
                      key={n.href}
                      href={n.href}
                      title={collapsed ? n.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex h-10 items-center rounded-xl text-[14.5px] font-medium transition-colors",
                        collapsed ? "justify-center" : "gap-3 px-3",
                        active ? "bg-surface text-fg shadow-[0_0_0_1px_var(--line)]" : "text-muted hover:bg-black/[0.04] hover:text-fg dark:hover:bg-white/[0.05]",
                      )}
                    >
                      <n.icon className={cn("size-[19px] shrink-0", active && "text-accent")} strokeWidth={1.75} />
                      {!collapsed && <span className="flex-1">{n.label}</span>}
                      {n.href === "/app/review" && due > 0 && (
                        collapsed
                          ? <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent" />
                          : <span className="num rounded-full bg-accent px-2 text-xs font-semibold leading-5 text-accent-fg">{due}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <Link
          href={PROFILE_NAV.href}
          title={collapsed ? PROFILE_NAV.label : undefined}
          aria-current={isActive(path, PROFILE_NAV.href) ? "page" : undefined}
          className={cn(
            "flex h-10 items-center rounded-xl text-[14.5px] font-medium transition-colors",
            collapsed ? "justify-center" : "gap-3 px-3",
            isActive(path, PROFILE_NAV.href) ? "bg-surface text-fg shadow-[0_0_0_1px_var(--line)]" : "text-muted hover:bg-black/[0.04] hover:text-fg dark:hover:bg-white/[0.05]",
          )}
        >
          <PROFILE_NAV.icon className={cn("size-[19px] shrink-0", isActive(path, PROFILE_NAV.href) && "text-accent")} strokeWidth={1.75} />
          {!collapsed && PROFILE_NAV.label}
        </Link>
      </aside>

      {/* Content panel */}
      <div className="min-w-0 flex-1 bg-bg md:min-h-[calc(100dvh-1.5rem)] md:rounded-[28px] md:border md:border-line">
        {/* Top bar */}
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur sm:px-8 md:static md:h-[72px] md:rounded-t-[28px] md:border-b-0 md:bg-transparent md:px-10 md:backdrop-blur-none">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Link href={APP_HOME} className="mr-2 flex items-center gap-2 md:hidden" aria-label="Kursora home">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/kursora-mark.png" alt="" width={28} height={28} className="size-7 rounded-lg" />
              <span className="text-[17px] font-semibold tracking-[-0.03em]">Kursora</span>
            </Link>
            {trail.map((c, i) => (
              <span key={c} className={cn(i < trail.length - 1 ? "text-subtle" : "text-fg")}>
                {c}{i < trail.length - 1 && <span className="mx-2 text-subtle">/</span>}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <span className="mr-1 hidden items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[13px] sm:flex" title="Days in a row with study activity">
              <Flame className={cn("size-4", streak > 0 ? "text-warn" : "text-subtle")} />
              <span className="num font-semibold">{streak}</span><span className="text-muted">day streak</span>
            </span>
            <Link href="/app/review" className="relative rounded-full p-2.5 text-muted hover:bg-surface-2 hover:text-fg" aria-label={due > 0 ? `${due} words due for review` : "Review"}>
              <Bell className="size-5" strokeWidth={1.75} />
              {due > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-accent ring-2 ring-bg" />}
            </Link>
            <button onClick={toggleTheme} className="rounded-full p-2.5 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Toggle light and dark theme">
              <Sun className="hidden size-5 [[data-theme=dark]_&]:block" strokeWidth={1.75} />
              <Moon className="size-5 [[data-theme=dark]_&]:hidden" strokeWidth={1.75} />
            </button>
            <Link href="/app/profile" className="rounded-full p-2.5 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Profile">
              <UserRound className="size-5" strokeWidth={1.75} />
            </Link>
            <Link href="/app/settings" className="hidden rounded-full p-2.5 text-muted hover:bg-surface-2 hover:text-fg sm:block" aria-label="Settings">
              <SettingsIcon className="size-5" strokeWidth={1.75} />
            </Link>
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1080px] px-4 pb-28 pt-4 sm:px-8 md:px-10 md:pb-16 md:pt-4">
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
            <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={cn("relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium", active ? "text-accent" : "text-muted")}>
              <n.icon className="size-5" strokeWidth={active ? 2.1 : 1.75} />
              {n.label}
              {n.href === "/app/review" && due > 0 && <span className="num absolute right-[22%] top-1.5 rounded-full bg-accent px-1.5 text-[10px] font-semibold leading-4 text-accent-fg">{due}</span>}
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
