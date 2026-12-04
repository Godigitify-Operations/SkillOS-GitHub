"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  FileText,
  Code2,
  Users,
  Award,
} from "lucide-react";
import { useSession } from "@/lib/auth/use-session";
import type { NavRow } from "@/lib/auth/navigation";
import { navIcon } from "./nav-icons";
import { hasPage } from "./implemented-routes";
import { comingSoon } from "@/lib/coming-soon";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { MenuType } from "@/services/types/enums";
import {
  DASHBOARD_PATH,
  LEGACY_STUDENT_DASHBOARD_PATH,
  COURSES_PATH,
  CODE_STUDIO_PATH,
  COLLABORATE_PATH,
  STUDENT_SKILL_PASSPORT_PATH,
} from "@/lib/routes";

interface Props {
  onNavigate?: () => void;
  collapsed?: boolean;
}

interface StudentNavItem {
  id: string;
  label: string;
  route: string;
  icon: React.ComponentType<{ className?: string }>;
  menuType?: MenuType;
}

/** Core navigation items for the Student Portal */
const CORE_STUDENT_ITEMS: StudentNavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    route: DASHBOARD_PATH,
    icon: LayoutGrid,
  },
  {
    id: "courses",
    label: "Courses",
    route: COURSES_PATH,
    icon: FileText,
  },
  {
    id: "code-studio",
    label: "Code Studio",
    route: CODE_STUDIO_PATH,
    icon: Code2,
  },
  {
    id: "collaborate",
    label: "Collaborate",
    route: COLLABORATE_PATH,
    icon: Users,
  },
  {
    id: "skill-passport",
    label: "Skill Passport",
    route: STUDENT_SKILL_PASSPORT_PATH,
    icon: Award,
    menuType: MenuType.SkillPassport,
  },
];

/**
 * Dedicated Student Portal SidebarNav:
 * - Guarantees access to core Student Portal pages (Dashboard, Courses, Code Studio, Collaborate)
 * - Dynamically includes any additional permissions/menus granted via navigation.portal (e.g. Profile)
 * - Cleaned of all "Lipsum Text" placeholder sections
 * - Supports collapsed mode for IDE / Problem Solving screens
 */
export function StudentSidebarNav({ onNavigate, collapsed = false }: Props) {
  const pathname = usePathname();
  const { navigation, canSeeMenu, isLoading } = useSession();

  const isRouteActive = (route: string) => {
    if (route === DASHBOARD_PATH || route === LEGACY_STUDENT_DASHBOARD_PATH) {
      return (
        (pathname === DASHBOARD_PATH || pathname === LEGACY_STUDENT_DASHBOARD_PATH || pathname.endsWith(DASHBOARD_PATH)) &&
        !pathname.includes(COURSES_PATH) &&
        !pathname.includes(CODE_STUDIO_PATH) &&
        !pathname.includes(COLLABORATE_PATH) &&
        !pathname.includes(STUDENT_SKILL_PASSPORT_PATH)
      );
    }
    if (route.includes(COURSES_PATH)) {
      return pathname.includes(COURSES_PATH);
    }
    if (route.includes(CODE_STUDIO_PATH)) {
      return pathname.includes(CODE_STUDIO_PATH);
    }
    if (route.includes(COLLABORATE_PATH)) {
      return pathname.includes(COLLABORATE_PATH);
    }
    if (route.includes("/skill-passport")) {
      return pathname.includes("/skill-passport");
    }
    return pathname === route || pathname.startsWith(`${route}/`);
  };

  if (isLoading) {
    return (
      <div
        className={cn(
          "flex flex-col gap-2 py-2",
          collapsed ? "items-center px-2" : "px-4"
        )}
      >
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton
            key={i}
            className={cn(collapsed ? "size-10 rounded-xl" : "h-10 w-full rounded-md")}
          />
        ))}
      </div>
    );
  }

  // Filter out items already represented in CORE_STUDENT_ITEMS or handled in navbar (like Profile)
  const extraPortalRows = navigation.portal.filter((row: NavRow) => {
    if (!row.route) return false;
    const r = row.route.toLowerCase();
    const l = row.label.toLowerCase();
    // Exclude duplicates of Dashboard / Home
    if (r === "/dashboard" || r.includes("/dashboard") || l === "home" || l === "dashboard") {
      return false;
    }
    // Exclude Profile (accessed via the top navbar account dropdown)
    if (r.includes("/profile") || l.includes("profile")) {
      return false;
    }
    // Exclude duplicates of Courses, Code Studio, Collaborate, Skill Passport
    if (r.includes("/courses") || l.includes("course")) return false;
    if (r.includes("/code-studio") || l.includes("code studio")) return false;
    if (r.includes("/collaborate") || l.includes("collaborat")) return false;
    if (r.includes("/skill-passport") || l.includes("skill passport")) return false;
    return true;
  });

  return (
    <nav
      aria-label="Student Navigation"
      suppressHydrationWarning
      className={cn(
        "flex flex-1 flex-col gap-4 overflow-y-auto py-2 select-none",
        collapsed ? "items-center px-2" : "px-4"
      )}
    >
      {/* 1. Core Menu */}
      <div className={cn("flex flex-col gap-1.5", collapsed && "items-center w-full")}>
        {!collapsed && (
          <span className="px-3 text-[11px] font-bold tracking-wider text-slate-800 uppercase">
            MENU
          </span>
        )}

        {CORE_STUDENT_ITEMS.filter(
          (item) => item.menuType === undefined || canSeeMenu(item.menuType),
        ).map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(item.route);

          return (
            <Link
              key={item.id}
              href={item.route}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center rounded-xl transition-colors cursor-pointer",
                collapsed
                  ? "size-10 justify-center"
                  : "gap-3.5 rounded-md px-3.5 py-2.5 text-xs font-semibold",
                active
                  ? "bg-portal-theme-blue text-white font-bold shadow-xs"
                  : "text-slate-800 hover:bg-slate-200/80 hover:text-slate-950"
              )}
            >
              <Icon className={cn(collapsed ? "size-5" : "size-4", "shrink-0")} />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}

        {/* Any extra permission-driven portal items (e.g. Profile) */}
        {extraPortalRows.map((row: NavRow) => {
          const Icon = navIcon(row.icon);
          const route = row.route ?? "#";
          const active = isRouteActive(route);

          if (!hasPage(row.route)) {
            return (
              <button
                key={row.menuId}
                type="button"
                onClick={() => {
                  comingSoon(row.label);
                  onNavigate?.();
                }}
                title={collapsed ? row.label : undefined}
                className={cn(
                  "flex items-center rounded-xl transition-colors cursor-pointer",
                  collapsed
                    ? "size-10 justify-center"
                    : "gap-3.5 rounded-md px-3.5 py-2.5 text-xs font-semibold",
                  "text-slate-800 hover:bg-slate-200/80 hover:text-slate-950"
                )}
              >
                <Icon className={cn(collapsed ? "size-5" : "size-4", "shrink-0")} />
                {!collapsed && <span>{row.label}</span>}
              </button>
            );
          }

          return (
            <Link
              key={row.menuId}
              href={route}
              onClick={onNavigate}
              title={collapsed ? row.label : undefined}
              className={cn(
                "flex items-center rounded-xl transition-colors cursor-pointer",
                collapsed
                  ? "size-10 justify-center"
                  : "gap-3.5 rounded-md px-3.5 py-2.5 text-xs font-semibold",
                active
                  ? "bg-portal-theme-blue text-white font-bold shadow-xs"
                  : "text-slate-800 hover:bg-slate-200/80 hover:text-slate-950"
              )}
            >
              <Icon className={cn(collapsed ? "size-5" : "size-4", "shrink-0")} />
              {!collapsed && <span>{row.label}</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
