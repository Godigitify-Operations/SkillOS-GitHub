"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  FileText,
  Code2,
  ClipboardList,
  ChevronDown,
  ChevronRight,
  PieChart,
  Calendar,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  onNavigate?: () => void;
}

/**
 * SidebarNav matching Figma Node #338:5721, #452:1253 & User Screenshot:
 * - Section 1: MENU (Dashboard, Courses, Code Studio with active solid blue pill)
 * - Section 2: Lipsum Text (expandable with blue dot bullets, PieChart item)
 * - Section 3: Lipsum Text (Calendar, Settings)
 */
export function SidebarNav({ onNavigate }: Props) {
  const pathname = usePathname();
  const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(true);

  // Active state detection
  const isDashboardActive = pathname.endsWith("/dashboard");
  const isCoursesActive = pathname === "/courses" || pathname === "/students/courses";
  const isCodeStudioActive =
    pathname.startsWith("/code-studio") || pathname.startsWith("/students/code-studio");

  return (
    <nav aria-label="Main" className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-2">
      {/* Section 1: MENU (#338:5783 & #452:1315) */}
      <div className="flex flex-col gap-1.5">
        <span className="px-3 text-[11px] font-bold tracking-wider text-slate-800 uppercase">
          MENU
        </span>

        {/* Dashboard Link */}
        <Link
          href="/students/dashboard"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3.5 rounded-md px-3.5 py-2.5 text-xs font-semibold transition-colors",
            isDashboardActive && !isCoursesActive && !isCodeStudioActive
              ? "bg-[#2F49E2] text-white font-bold shadow-xs"
              : "text-slate-800 hover:bg-slate-200/80 hover:text-slate-950",
          )}
        >
          <LayoutGrid className="size-4 shrink-0" />
          <span>Dashboard</span>
        </Link>

        {/* Courses Link */}
        <Link
          href="/students/courses"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3.5 rounded-md px-3.5 py-2.5 text-xs font-semibold transition-colors",
            isCoursesActive
              ? "bg-[#2F49E2] text-white font-bold shadow-xs"
              : "text-slate-800 hover:bg-slate-200/80 hover:text-slate-950",
          )}
        >
          <FileText className="size-4 shrink-0" />
          <span>Courses</span>
        </Link>

        {/* Code Studio Link (Figma Node #452:1332 - Code Studio for University Student) */}
        <Link
          href="/students/code-studio"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3.5 rounded-md px-3.5 py-2.5 text-xs font-semibold transition-colors",
            isCodeStudioActive
              ? "bg-[#2F49E2] text-white font-bold shadow-xs"
              : "text-slate-800 hover:bg-slate-200/80 hover:text-slate-950",
          )}
        >
          <Code2 className="size-4 shrink-0" />
          <span>Code Studio</span>
        </Link>
      </div>

      <hr className="border-slate-200/80" />

      {/* Section 2: Lipsum Text (#338:5747) */}
      <div className="flex flex-col gap-1.5">
        <span className="px-3 text-[11px] font-bold tracking-wider text-slate-800 uppercase">
          Lipsum Text
        </span>

        {/* Expandable Dropdown Item */}
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setIsWorkspaceOpen(!isWorkspaceOpen)}
            className="flex items-center justify-between rounded-md px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200/80 hover:text-slate-950"
          >
            <div className="flex items-center gap-3.5">
              <ChevronDown
                className={cn(
                  "size-3.5 text-slate-600 transition-transform duration-150",
                  !isWorkspaceOpen && "-rotate-90",
                )}
              />
              <ClipboardList className="size-4 shrink-0 text-slate-700" />
              <span>Lipsum text</span>
            </div>
          </button>

          {/* Sub-items with Blue Bullet Dots (#338:5762 - #338:5769) */}
          {isWorkspaceOpen && (
            <div className="ml-10 flex flex-col gap-2 py-1">
              <div className="flex items-center gap-2.5 text-xs font-medium text-slate-800 cursor-pointer hover:text-blue-600">
                <span className="size-1.5 rounded-full bg-[#2563EB]" />
                <span>Lipsum text</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs font-medium text-slate-800 cursor-pointer hover:text-blue-600">
                <span className="size-1.5 rounded-full bg-[#2563EB]" />
                <span>Lipsum text</span>
              </div>
            </div>
          )}
        </div>

        {/* Second Item with Right Chevron */}
        <button
          type="button"
          className="flex items-center gap-3.5 rounded-md px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200/80 hover:text-slate-950"
        >
          <ChevronRight className="size-3.5 text-slate-600" />
          <PieChart className="size-4 shrink-0 text-slate-700" />
          <span>Lipsum text</span>
        </button>
      </div>

      <hr className="border-slate-200/80" />

      {/* Section 3: Lipsum Text (#338:5722) */}
      <div className="flex flex-col gap-1.5">
        <span className="px-3 text-[11px] font-bold tracking-wider text-slate-800 uppercase">
          Lipsum Text
        </span>

        <Link
          href="#"
          onClick={onNavigate}
          className="flex items-center gap-3.5 rounded-md px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200/80 hover:text-slate-950"
        >
          <Calendar className="size-4 shrink-0 text-slate-700" />
          <span>Lipsum text</span>
        </Link>

        <Link
          href="#"
          onClick={onNavigate}
          className="flex items-center gap-3.5 rounded-md px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200/80 hover:text-slate-950"
        >
          <Settings className="size-4 shrink-0 text-slate-700" />
          <span>Lipsum text</span>
        </Link>
      </div>
    </nav>
  );
}
