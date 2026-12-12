import type { Metadata } from "next";
import { Toaster } from "@/components/ui/toast";
import { LocaleProvider } from "@/lib/i18n/client";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: true },
};

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <LocaleProvider locale={await getLocale()}>
      {children}
      <Toaster />
    </LocaleProvider>
  );
}
