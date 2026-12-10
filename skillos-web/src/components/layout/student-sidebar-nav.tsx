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
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  useSidebar,
} from "@/components/ui/sidebar";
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
export function StudentSidebarNav({ onNavigate }: Props) {
  const pathname = usePathname();
  const { navigation, canSeeMenu, isLoading } = useSession();
  const { setOpenMobile } = useSidebar();

  const handleNavigate = () => {
    setOpenMobile(false);
    onNavigate?.();
  };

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
      <SidebarGroup className="px-3 py-2">
        <SidebarMenu>
          {Array.from({ length: 5 }).map((_, i) => (
            <SidebarMenuItem key={i}>
              <SidebarMenuSkeleton showIcon />
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>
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
    <nav aria-label="Student Navigation" suppressHydrationWarning className="flex flex-1 flex-col">
      <SidebarGroup className="px-3 py-2">
        <SidebarGroupLabel className="px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          Menu
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu className="gap-1">
            {CORE_STUDENT_ITEMS.filter(
              (item) => item.menuType === undefined || canSeeMenu(item.menuType),
            ).map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.route);

              return (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    tone="light"
                    isActive={active}
                    tooltip={item.label}
                    render={<Link href={item.route} onClick={handleNavigate} />}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}

            {/* Any extra permission-driven portal items */}
            {extraPortalRows.map((row: NavRow) => {
              const Icon = navIcon(row.icon);
              const route = row.route ?? "#";
              const active = isRouteActive(route);

              return (
                <SidebarMenuItem key={row.menuId}>
                  {!hasPage(row.route) ? (
                    <SidebarMenuButton
                      tone="light"
                      tooltip={row.label}
                      render={<button type="button" />}
                      onClick={() => {
                        comingSoon(row.label);
                        handleNavigate();
                      }}
                    >
                      <Icon />
                      <span>{row.label}</span>
                    </SidebarMenuButton>
                  ) : (
                    <SidebarMenuButton
                      tone="light"
                      isActive={active}
                      tooltip={row.label}
                      render={<Link href={route} onClick={handleNavigate} />}
                      aria-current={active ? "page" : undefined}
                    >
                      <Icon />
                      <span>{row.label}</span>
                    </SidebarMenuButton>
                  )}
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </nav>
  );
}
