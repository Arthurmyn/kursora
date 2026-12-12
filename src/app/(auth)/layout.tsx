import type { Metadata } from "next";
import { Toaster } from "@/components/ui/toast";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: true },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster />
    </>
  );
}
