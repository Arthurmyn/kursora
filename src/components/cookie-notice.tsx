"use client";

import { useSyncExternalStore } from "react";

const KEY = "kursora-cookie-notice";
const subs = new Set<() => void>();

const read = () => {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

/**
 * Kursora uses only storage it needs to work (session, settings, offline data), so this is a notice,
 * not a consent prompt. If tracking cookies are ever added, this must become an opt-in choice.
 */
export function CookieNotice() {
  // Rendered as "dismissed" on the server so the banner never flashes for people who closed it.
  const dismissed = useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, read, () => true);
  if (dismissed) return null;

  const close = () => {
    try {
      window.localStorage.setItem(KEY, "1");
    } catch {
      /* shown again next visit */
    }
    subs.forEach((s) => s());
  };

  return (
    <div role="region" aria-label="Cookie notice" className="fixed inset-x-3 bottom-3 z-[200] mx-auto max-w-xl rounded-2xl border border-line bg-surface p-4 text-sm text-fg shadow-[var(--shadow)] sm:bottom-5">
      <p className="text-muted">
        Kursora uses only essential cookies and browser storage: to keep you signed in, save your progress and settings, and work offline. No advertising or tracking cookies.{" "}
        <a href="/privacy" className="font-medium text-accent-ink underline">Privacy Policy</a>
      </p>
      <div className="mt-3 flex justify-end">
        <button type="button" onClick={close} className="h-9 rounded-[10px] bg-accent px-4 text-sm font-medium text-accent-fg hover:bg-accent-hover">
          OK
        </button>
      </div>
    </div>
  );
}
