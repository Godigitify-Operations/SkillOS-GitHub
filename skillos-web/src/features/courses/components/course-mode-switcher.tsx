"use client";

import { Fragment } from "react";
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
}

const ALL_TABS: TabOption[] = [
  { id: "university", title: "University Courses" },
  { id: "all", title: "SkillOS Courses" },
  { id: "my", title: "My Courses" },
];

/**
 * Compact segmented switcher for switching between University, All, and My Courses.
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
      role="tablist"
      aria-label="Course view mode"
      className="inline-flex flex-wrap items-center gap-3"
    >
      {tabs.map((tab, idx) => {
        const isActive = mode === tab.id;

        return (
          <Fragment key={tab.id}>
            {idx > 0 && (
              <span className="h-4 w-px bg-slate-300" aria-hidden="true" />
            )}
            <button
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onModeChange(tab.id)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 py-1 text-[13px] transition-colors",
                isActive
                  ? "font-semibold text-[#3546CA]"
                  : "font-medium text-slate-600 hover:text-slate-900",
              )}
            >
              {tab.id === "university" ? (
                <Image
                  src={universityLogoUrl || "/courses/university-logo.png"}
                  alt=""
                  width={16}
                  height={16}
                  className="size-4 shrink-0 rounded-xs object-contain"
                />
              ) : tab.id === "all" ? (
                <Code2 className="size-4 shrink-0" aria-hidden="true" />
              ) : (
                <BookOpen className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span>{tab.title}</span>
            </button>
          </Fragment>
        );
      })}
    </div>
  );
}
