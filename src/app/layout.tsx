import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const ui = Inter({ variable: "--font-ui", subsets: ["latin", "latin-ext", "cyrillic"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Kursora · Personal IELTS trainer", template: "%s · Kursora" },
  description:
    "Kursora is a personal IELTS trainer: your own vocabulary with spaced repetition, Listening, Reading, Writing and Speaking practice, and a weekly study plan.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f4f1" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0d11" },
  ],
};

// Runs before first paint so the saved theme never flashes (the landing page ignores it).
const themeScript = `(function(){try{var t=null;var s=localStorage.getItem('lexis:settings');if(s){t=JSON.parse(s).theme}
var d=t==='dark'||((t!=='light')&&window.matchMedia('(prefers-color-scheme: dark)').matches);
document.documentElement.dataset.theme=d?'dark':'light'}catch(e){}})()`;

/** The site root is the landing page; the platform lives under /app with its own layout (app/app/layout.tsx). */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={ui.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
