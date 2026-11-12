"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  FileText,
  Code2,
  Users,
  ClipboardList,
  ChevronDown,
  ChevronRight,
  PieChart,
  Calendar,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  STUDENT_DASHBOARD_PATH,
  STUDENT_COURSES_PATH,
  STUDENT_CODE_STUDIO_PATH,
  STUDENT_COLLABORATE_PATH,
} from "@/lib/routes";

interface Props {
  onNavigate?: () => void;
  collapsed?: boolean;
}

/**
 * Student SidebarNav matching Figma Node #338:5721, #452:1253:
 * - Section 1: MENU (Dashboard, Courses, Code Studio)
 * - Section 2: Lipsum Text (expandable with blue dot bullets, PieChart item)
 * - Section 3: Lipsum Text (Calendar, Settings)
 * - Supports collapsed mode for IDE / Problem Solving screens (icon rail with tooltips)
 */
export function SidebarNav({ onNavigate, collapsed = false }: Props) {
  const pathname = usePathname();
  const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(true);

  // Active state detection supporting both /dashboard and /students/dashboard
  const isDashboardActive = pathname === "/dashboard" || pathname.endsWith("/dashboard");
  const isCoursesActive = pathname === "/courses" || pathname.includes("/courses");
  const isCodeStudioActive = pathname.includes("/code-studio");
  const isCollaborateActive = pathname.includes("/collaborate") || pathname.includes("/workspace");

  const dashboardHref = STUDENT_DASHBOARD_PATH;
  const coursesHref = STUDENT_COURSES_PATH;
  const codeStudioHref = STUDENT_CODE_STUDIO_PATH;
  const collaborateHref = STUDENT_COLLABORATE_PATH;

  return (
    <nav
      aria-label="Main"
      suppressHydrationWarning
      className={cn(
        "flex flex-1 flex-col gap-4 overflow-y-auto py-2",
        collapsed ? "items-center px-2" : "px-4"
      )}
    >
      {/* Section 1: MENU */}
      <div className={cn("flex flex-col gap-1.5", collapsed && "items-center w-full")}>
        {!collapsed && (
          <span className="px-3 text-[11px] font-bold tracking-wider text-slate-800 uppercase">
            MENU
          </span>
        )}

        {/* Dashboard Link */}
        <Link
          href={dashboardHref}
          onClick={onNavigate}
          title="Dashboard"
          className={cn(
            "flex items-center rounded-xl transition-colors cursor-pointer",
            collapsed
              ? "size-10 justify-center"
              : "gap-3.5 rounded-md px-3.5 py-2.5 text-xs font-semibold",
            isDashboardActive && !isCoursesActive && !isCodeStudioActive && !isCollaborateActive
              ? "bg-portal-theme-blue text-white font-bold shadow-xs"
              : "text-slate-800 hover:bg-slate-200/80 hover:text-slate-950",
          )}
        >
          <LayoutGrid className={cn(collapsed ? "size-5" : "size-4", "shrink-0")} />
          {!collapsed && <span>Dashboard</span>}
        </Link>

        {/* Courses Link */}
        <Link
          href={coursesHref}
          onClick={onNavigate}
          title="Courses"
          className={cn(
            "flex items-center rounded-xl transition-colors cursor-pointer",
            collapsed
              ? "size-10 justify-center"
              : "gap-3.5 rounded-md px-3.5 py-2.5 text-xs font-semibold",
            isCoursesActive
              ? "bg-portal-theme-blue text-white font-bold shadow-xs"
              : "text-slate-800 hover:bg-slate-200/80 hover:text-slate-950",
          )}
        >
          <FileText className={cn(collapsed ? "size-5" : "size-4", "shrink-0")} />
          {!collapsed && <span>Courses</span>}
        </Link>

        {/* Code Studio Link */}
        <Link
          href={codeStudioHref}
          onClick={onNavigate}
          title="Code Studio"
          className={cn(
            "flex items-center rounded-xl transition-colors cursor-pointer",
            collapsed
              ? "size-10 justify-center"
              : "gap-3.5 rounded-md px-3.5 py-2.5 text-xs font-semibold",
            isCodeStudioActive && !isCollaborateActive
              ? "bg-portal-theme-blue text-white font-bold shadow-xs"
              : "text-slate-800 hover:bg-slate-200/80 hover:text-slate-950",
          )}
        >
          <Code2 className={cn(collapsed ? "size-5" : "size-4", "shrink-0")} />
          {!collapsed && <span>Code Studio</span>}
        </Link>

        {/* Collaborate Link */}
        <Link
          href={collaborateHref}
          onClick={onNavigate}
          title="Collaborate"
          className={cn(
            "flex items-center rounded-xl transition-colors cursor-pointer",
            collapsed
              ? "size-10 justify-center"
              : "gap-3.5 rounded-md px-3.5 py-2.5 text-xs font-semibold",
            isCollaborateActive
              ? "bg-portal-theme-blue text-white font-bold shadow-xs"
              : "text-slate-800 hover:bg-slate-200/80 hover:text-slate-950",
          )}
        >
          <Users className={cn(collapsed ? "size-5" : "size-4", "shrink-0")} />
          {!collapsed && <span>Collaborate</span>}
        </Link>
      </div>

      <hr className={cn("border-slate-200/80", collapsed ? "w-8 self-center" : "w-full")} />

      {/* Section 2: Lipsum Text (#338:5747) */}
      <div className={cn("flex flex-col gap-1.5", collapsed && "items-center w-full")}>
        {!collapsed && (
          <span className="px-3 text-[11px] font-bold tracking-wider text-slate-800 uppercase">
            Lipsum Text
          </span>
        )}

        {/* Expandable Dropdown Item */}
        <div className={cn("flex flex-col gap-1", collapsed && "items-center w-full")}>
          <button
            type="button"
            title="Lipsum text"
            onClick={() => setIsWorkspaceOpen(!isWorkspaceOpen)}
            suppressHydrationWarning
            className={cn(
              "flex items-center rounded-xl text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200/80 hover:text-slate-950 cursor-pointer",
              collapsed ? "size-10 justify-center" : "justify-between rounded-md px-3.5 py-2.5"
            )}
          >
            <div className={cn("flex items-center", collapsed ? "justify-center" : "gap-3.5")}>
              {!collapsed && (
                <ChevronDown
                  className={cn(
                    "size-3.5 text-slate-600 transition-transform duration-150",
                    !isWorkspaceOpen && "-rotate-90",
                  )}
                />
              )}
              <ClipboardList className={cn(collapsed ? "size-5" : "size-4", "shrink-0 text-slate-700")} />
              {!collapsed && <span>Lipsum text</span>}
            </div>
          </button>

          {/* Sub-items with Blue Bullet Dots (#338:5762 - #338:5769) */}
          {isWorkspaceOpen && !collapsed && (
            <div className="ml-10 flex flex-col gap-2 py-1">
              <div className="flex items-center gap-2.5 text-xs font-medium text-slate-800 cursor-pointer hover:text-blue-600">
                <span className="size-1.5 rounded-full bg-course-blue-btn" />
                <span>Lipsum text</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs font-medium text-slate-800 cursor-pointer hover:text-blue-600">
                <span className="size-1.5 rounded-full bg-course-blue-btn" />
                <span>Lipsum text</span>
              </div>
            </div>
          )}
        </div>

        {/* Second Item with Right Chevron */}
        <button
          type="button"
          title="Lipsum text"
          suppressHydrationWarning
          className={cn(
            "flex items-center rounded-xl text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200/80 hover:text-slate-950 cursor-pointer",
            collapsed ? "size-10 justify-center" : "gap-3.5 rounded-md px-3.5 py-2.5"
          )}
        >
          {!collapsed && <ChevronRight className="size-3.5 text-slate-600" />}
          <PieChart className={cn(collapsed ? "size-5" : "size-4", "shrink-0 text-slate-700")} />
          {!collapsed && <span>Lipsum text</span>}
        </button>
      </div>

      <hr className={cn("border-slate-200/80", collapsed ? "w-8 self-center" : "w-full")} />

      {/* Section 3: Lipsum Text (#338:5722) */}
      <div className={cn("flex flex-col gap-1.5", collapsed && "items-center w-full")}>
        {!collapsed && (
          <span className="px-3 text-[11px] font-bold tracking-wider text-slate-800 uppercase">
            Lipsum Text
          </span>
        )}

        <Link
          href="#"
          title="Lipsum text"
          onClick={onNavigate}
          className={cn(
            "flex items-center rounded-xl text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200/80 hover:text-slate-950 cursor-pointer",
            collapsed ? "size-10 justify-center" : "gap-3.5 rounded-md px-3.5 py-2.5"
          )}
        >
          <Calendar className={cn(collapsed ? "size-5" : "size-4", "shrink-0 text-slate-700")} />
          {!collapsed && <span>Lipsum text</span>}
        </Link>

        <Link
          href="#"
          title="Lipsum text"
          onClick={onNavigate}
          className={cn(
            "flex items-center rounded-xl text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200/80 hover:text-slate-950 cursor-pointer",
            collapsed ? "size-10 justify-center" : "gap-3.5 rounded-md px-3.5 py-2.5"
          )}
        >
          <Settings className={cn(collapsed ? "size-5" : "size-4", "shrink-0 text-slate-700")} />
          {!collapsed && <span>Lipsum text</span>}
        </Link>
      </div>
    </nav>
  );
}
