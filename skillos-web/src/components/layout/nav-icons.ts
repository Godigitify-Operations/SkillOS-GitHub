import { createElement } from "react";
import {
  Award,
  BarChart3,
  BellRing,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Building2,
  CheckSquare,
  Circle,
  FileText,
  FolderOpen,
  Gift,
  GraduationCap,
  Headset,
  KeyRound,
  Landmark,
  Layers,
  LayoutDashboard,
  Mail,
  Newspaper,
  ScrollText,
  Settings,
  ShieldCheck,
  Trophy,
  User,
  UserCheck,
  UserCog,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";

/**
 * The icons a seeded menu may name, by their lucide export name.
 *
 * An explicit map rather than a dynamic import: `lucide-react` ships hundreds of icons and a
 * dynamic lookup defeats tree-shaking, putting every one of them in the bundle to serve twenty-three
 * rows. Adding an icon here is the one code change a new menu needs.
 */
const NAV_ICONS: Record<string, LucideIcon> = {
  Award,
  BarChart3,
  BellRing,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Building2,
  CheckSquare,
  FileText,
  FolderOpen,
  Gift,
  GraduationCap,
  Headset,
  KeyRound,
  Landmark,
  Layers,
  LayoutDashboard,
  Mail,
  Newspaper,
  ScrollText,
  Settings,
  ShieldCheck,
  Trophy,
  User,
  UserCheck,
  UserCog,
  Users,
  Video,
};

/**
 * `Circle` for anything unrecognised — a seeded name this build does not know draws a neutral dot
 * rather than throwing or leaving a hole in the row. The row still works; only the picture is
 * generic.
 */
export function navIcon(name: string | null | undefined): LucideIcon {
  return (name && NAV_ICONS[name]) || Circle;
}

/**
 * `navIcon()` as a component. Render this rather than `const Icon = navIcon(...)` inside a
 * component body — the React compiler treats a component picked during render as one created during
 * render, and remounts (and lints) it accordingly.
 */
export function NavIcon({ name, className }: { name: string | null | undefined; className?: string }) {
  return createElement(navIcon(name), { className });
}
