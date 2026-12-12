import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Kursora" },
  // The platform is a personal workspace: only the landing page is meant for search results.
  robots: { index: false, follow: false },
};

export default function PlatformLayout({ children }: LayoutProps<"/app">) {
  return <AppShell>{children}</AppShell>;
}
