import {
  AudioLines, BookOpen, BookOpenCheck, BookText, ClipboardCheck, Headphones, Mic, SquarePen, UserRound, Layers, LayoutDashboard, PenLine, RotateCcw, Settings,
  type LucideIcon,
} from "lucide-react";

/** The platform lives under /app; the site root is the landing page. */
export const APP_HOME = "/app";

export interface NavItem { href: string; label: string; icon: LucideIcon; primary?: boolean }
export interface NavGroup { label: string; items: NavItem[] }

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Study",
    items: [
      { href: APP_HOME, label: "Dashboard", icon: LayoutDashboard, primary: true },
      { href: "/app/learn", label: "Learn", icon: BookOpenCheck, primary: true },
      { href: "/app/flashcards", label: "Flashcards", icon: Layers, primary: true },
      { href: "/app/review", label: "Review", icon: RotateCcw, primary: true },
    ],
  },
  {
    label: "Tests",
    items: [
      { href: "/app/listening", label: "Listening", icon: Headphones },
      { href: "/app/listening/training", label: "Listening drills", icon: AudioLines },
      { href: "/app/reading", label: "Reading", icon: BookOpen },
      { href: "/app/writing", label: "Writing", icon: SquarePen },
      { href: "/app/speaking", label: "Speaking", icon: Mic },
      { href: "/app/mock", label: "Full Mock Test", icon: ClipboardCheck },
    ],
  },
  {
    label: "Words",
    items: [
      { href: "/app/library", label: "Library", icon: BookText },
      { href: "/app/practice", label: "Sentence practice", icon: PenLine },
    ],
  },
  {
    label: "You",
    items: [
      { href: "/app/settings", label: "Settings", icon: Settings },
    ],
  },
];

/** Pinned to the bottom of the sidebar, outside the groups. Progress lives inside it. */
export const PROFILE_NAV: NavItem = { href: "/app/profile", label: "Profile", icon: UserRound };

export const NAV: NavItem[] = [...NAV_GROUPS.flatMap((g) => g.items), PROFILE_NAV];
