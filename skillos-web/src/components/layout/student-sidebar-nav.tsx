"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  FileText,
  FileCheck2,
  Trophy,
  Award,
  Settings,
  Terminal,
} from "lucide-react";
import { useSession } from "@/lib/auth/use-session";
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
  COMPILER_PATH,
  COLLABORATE_PATH,
  STUDENT_SKILL_PASSPORT_PATH,
  STUDENT_SUBMISSIONS_PATH,
  STUDENT_CONTESTS_PATH,
  STUDENT_LEADERBOARD_PATH,
  STUDENT_SETTINGS_PATH,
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

/** Core navigation items for the Student Portal, in sidebar order. */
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
    id: "submissions",
    label: "Submissions",
    route: STUDENT_SUBMISSIONS_PATH,
    icon: FileCheck2,
  },
  {
    id: "contests",
    label: "Contests",
    route: STUDENT_CONTESTS_PATH,
    icon: Trophy,
    menuType: MenuType.StudentContests,
  },
  {
    id: "skill-passport",
    label: "Skill Passport",
    route: STUDENT_SKILL_PASSPORT_PATH,
    icon: Award,
    menuType: MenuType.SkillPassport,
  },
  {
    id: "compiler",
    label: "Compiler",
    route: COMPILER_PATH,
    icon: Terminal,
  },
];

/** Pinned to the bottom of the sidebar, below the main menu. */
const SETTINGS_ITEM: StudentNavItem = {
  id: "settings",
  label: "Settings",
  route: STUDENT_SETTINGS_PATH,
  icon: Settings,
};

/**
 * Dedicated Student Portal SidebarNav:
 * - Guarantees access to core Student Portal pages (Dashboard, Courses, Submissions, Contests,
 *   Skill Passport), with Settings pinned to the bottom
 * - Code Studio and Collaborate are reached from within courses/labs, not the sidebar
 * - Shows only these fixed items; other portal menus from the API are not listed here
 * - Supports collapsed mode for IDE / Problem Solving screens
 */
export function StudentSidebarNav({ onNavigate }: Props) {
  const pathname = usePathname();
  const { canSeeMenu, isLoading } = useSession();
  const { setOpenMobile } = useSidebar();

  const handleNavigate = () => {
    setOpenMobile(false);
    onNavigate?.();
  };

  const isRouteActive = (route: string) => {
    if (route === DASHBOARD_PATH || route === LEGACY_STUDENT_DASHBOARD_PATH) {
      return pathname === DASHBOARD_PATH || pathname === LEGACY_STUDENT_DASHBOARD_PATH;
    }
    // Code Studio / Collaborate have no menu of their own; they belong to course work.
    if (route === COURSES_PATH) {
      return (
        pathname.startsWith(COURSES_PATH) ||
        pathname.startsWith(CODE_STUDIO_PATH) ||
        pathname.startsWith(COLLABORATE_PATH)
      );
    }
    // The leaderboard is part of the contests area.
    if (route === STUDENT_CONTESTS_PATH) {
      return (
        pathname === STUDENT_CONTESTS_PATH ||
        pathname.startsWith(`${STUDENT_CONTESTS_PATH}/`) ||
        pathname.startsWith(STUDENT_LEADERBOARD_PATH)
      );
    }
    return pathname === route || pathname.startsWith(`${route}/`);
  };

  const renderItem = (item: StudentNavItem) => {
    const Icon = item.icon;
    if (!hasPage(item.route)) {
      return (
        <SidebarMenuItem key={item.id}>
          <SidebarMenuButton
            tone="light"
            tooltip={item.label}
            render={<button type="button" />}
            onClick={() => {
              comingSoon(item.label);
              handleNavigate();
            }}
          >
            <Icon />
            <span>{item.label}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    }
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
  };

  if (isLoading) {
    return (
      <SidebarGroup className="px-3 py-2 group-data-[collapsible=icon]:px-3!">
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

  return (
    <nav aria-label="Student Navigation" suppressHydrationWarning className="flex flex-1 flex-col">
      <SidebarGroup className="px-3 py-2 group-data-[collapsible=icon]:px-3!">
        <SidebarGroupLabel className="px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          Menu
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu className="gap-1">
            {CORE_STUDENT_ITEMS.filter(
              (item) => item.menuType === undefined || canSeeMenu(item.menuType),
            ).map(renderItem)}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      {/* Settings pinned to the bottom of the sidebar */}
      <SidebarGroup className="mt-auto border-t border-slate-200/70 px-3 py-3 group-data-[collapsible=icon]:px-3!">
        <SidebarGroupContent>
          <SidebarMenu className="gap-1">{renderItem(SETTINGS_ITEM)}</SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </nav>
  );
}
