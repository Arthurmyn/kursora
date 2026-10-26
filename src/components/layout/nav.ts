import {
  BookOpenCheck, BookText, ChartNoAxesColumn, Layers, LayoutDashboard, NotebookPen, PenLine, RotateCcw, Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem { href: string; label: string; icon: LucideIcon; primary?: boolean }

export const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, primary: true },
  { href: "/learn", label: "Learn", icon: BookOpenCheck, primary: true },
  { href: "/flashcards", label: "Flashcards", icon: Layers, primary: true },
  { href: "/review", label: "Review", icon: RotateCcw, primary: true },
  { href: "/library", label: "Library", icon: BookText },
  { href: "/practice", label: "Sentence practice", icon: PenLine },
  { href: "/mistakes", label: "Mistake journal", icon: NotebookPen },
  { href: "/progress", label: "Progress", icon: ChartNoAxesColumn },
  { href: "/settings", label: "Settings", icon: Settings },
];
