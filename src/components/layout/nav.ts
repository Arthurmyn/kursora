import {
  AudioLines, BookOpen, BookOpenCheck, BookText, ClipboardCheck, Headphones, Mic, SquarePen, ChartNoAxesColumn, UserRound, Layers, LayoutDashboard, NotebookPen, PenLine, RotateCcw, Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem { href: string; label: string; icon: LucideIcon; primary?: boolean }
export interface NavGroup { label: string; items: NavItem[] }

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Study",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard, primary: true },
      { href: "/learn", label: "Learn", icon: BookOpenCheck, primary: true },
      { href: "/flashcards", label: "Flashcards", icon: Layers, primary: true },
      { href: "/review", label: "Review", icon: RotateCcw, primary: true },
    ],
  },
  {
    label: "Tests",
    items: [
      { href: "/listening", label: "Listening", icon: Headphones },
      { href: "/listening/training", label: "Listening drills", icon: AudioLines },
      { href: "/reading", label: "Reading", icon: BookOpen },
      { href: "/writing", label: "Writing", icon: SquarePen },
      { href: "/speaking", label: "Speaking", icon: Mic },
      { href: "/mock", label: "Full Mock Test", icon: ClipboardCheck },
    ],
  },
  {
    label: "Words",
    items: [
      { href: "/library", label: "Library", icon: BookText },
      { href: "/practice", label: "Sentence practice", icon: PenLine },
      { href: "/mistakes", label: "Mistake journal", icon: NotebookPen },
    ],
  },
  {
    label: "You",
    items: [
      { href: "/profile", label: "Profile", icon: UserRound },
      { href: "/progress", label: "Progress", icon: ChartNoAxesColumn },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export const NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
