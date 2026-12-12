"use client";

import Image from "next/image";
import { BookOpen, Code2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CourseMode } from "../types/course";

interface Props {
  mode: CourseMode;
  onModeChange: (mode: CourseMode) => void;
  isUniversityStudent: boolean;
  universityLogoUrl?: string;
}

interface TabOption {
  id: CourseMode;
  title: string;
  subtitle: string;
}

const ALL_TABS: TabOption[] = [
  {
    id: "university",
    title: "University Courses",
    subtitle: "Courses from your university",
  },
  {
    id: "all",
    title: "All Courses",
    subtitle: "Extra skills to go beyond curriculum",
  },
  {
    id: "my",
    title: "My Courses",
    subtitle: "Your enrolled courses & progress",
  },
];

/**
 * ModeSwitcherTabs matching Figma Screenshot & Node #338:5895:
 * - University students see 3 tabs: University Courses, All Courses, My Courses.
 * - Global students see 2 tabs: All Courses, My Courses.
 */
export function CourseModeSwitcher({
  mode,
  onModeChange,
  isUniversityStudent,
  universityLogoUrl,
}: Props) {
  const tabs = isUniversityStudent
    ? ALL_TABS
    : ALL_TABS.filter((tab) => tab.id !== "university");

  return (
    <div
      className={cn(
        "flex w-full flex-col gap-3 sm:flex-row sm:gap-4",
        isUniversityStudent ? "max-w-[890px]" : "max-w-[594px]",
      )}
    >
      {tabs.map((tab) => {
        const isActive = mode === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onModeChange(tab.id)}
            className={cn(
              "group relative flex flex-1 items-center gap-3.5 rounded-2xl p-4 text-left transition-all duration-200 cursor-pointer",
              isActive
                ? "bg-brand text-white shadow-[0px_4px_12px_rgba(47,73,226,0.25)]"
                : "border border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/60",
            )}
            aria-pressed={isActive}
          >
            {tab.id === "university" ? (
              <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-1 shadow-2xs">
                <Image
                  src={universityLogoUrl || "/courses/university-logo.png"}
                  alt="University Logo"
                  width={34}
                  height={34}
                  className="size-full object-contain"
                />
              </div>
            ) : (
              <div
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors",
                  isActive ? "bg-white text-brand" : "bg-slate-100 text-slate-800",
                )}
              >
                {tab.id === "all" ? (
                  <Code2 className="size-5" />
                ) : (
                  <BookOpen className="size-5" />
                )}
              </div>
            )}

            <div className="flex flex-col">
              <span
                className={cn(
                  "font-sans text-sm font-bold tracking-tight",
                  isActive ? "text-white" : "text-slate-900",
                )}
              >
                {tab.title}
              </span>
              <span
                className={cn(
                  "text-[11px] leading-tight font-medium",
                  isActive ? "text-blue-100" : "text-slate-700",
                )}
              >
                {tab.subtitle}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
