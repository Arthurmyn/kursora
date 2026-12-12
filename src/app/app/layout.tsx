import type { Metadata } from "next";
import { AccessGate } from "@/components/access/access-gate";
import { AppShell } from "@/components/layout/app-shell";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Kursora" },
  // The platform is a personal workspace: only the public pages are meant for search results.
  robots: { index: false, follow: false },
};

export default function PlatformLayout({ children }: LayoutProps<"/app">) {
  return (
    <AccessGate>
      <AppShell>{children}</AppShell>
    </AccessGate>
  );
}
