"use client";

import Image from "next/image";
import { Code2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CourseMode } from "../types/course";

interface Props {
  mode: CourseMode;
  onModeChange: (mode: CourseMode) => void;
}

/**
 * ModeSwitcherTabs matching Figma Screenshot & Node #338:5895:
 * Features Chandigarh University crest on active University Courses tab,
 * and Code2 brackets icon on Skill Courses tab.
 */
export function CourseModeSwitcher({ mode, onModeChange }: Props) {
  const isUniversity = mode === "university";

  return (
    <div className="flex w-full max-w-[594px] flex-col gap-3 sm:flex-row sm:gap-4">
      {/* University Courses Tab (#338:5896) */}
      <button
        type="button"
        onClick={() => onModeChange("university")}
        className={cn(
          "group relative flex flex-1 items-center gap-3.5 rounded-2xl p-4 text-left transition-all duration-200",
          isUniversity
            ? "bg-[#2F49E2] text-white shadow-[0px_4px_12px_rgba(47,73,226,0.25)]"
            : "border border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/60",
        )}
        aria-pressed={isUniversity}
      >
        {/* White square containing Chandigarh University crest */}
        <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-1 shadow-2xs">
          <Image
            src="/courses/university-logo.webp"
            alt="University Logo"
            width={34}
            height={34}
            className="size-full object-contain"
          />
        </div>
        <div className="flex flex-col">
          <span
            className={cn(
              "font-sans text-sm font-bold tracking-tight",
              isUniversity ? "text-white" : "text-slate-900",
            )}
          >
            University Courses
          </span>
          <span
            className={cn(
              "text-[11px] leading-tight font-medium",
              isUniversity ? "text-blue-100" : "text-slate-700",
            )}
          >
            Courses from your university
          </span>
        </div>
      </button>

      {/* Skill Courses Tab (#338:5905) */}
      <button
        type="button"
        onClick={() => onModeChange("skills")}
        className={cn(
          "group relative flex flex-1 items-center gap-3.5 rounded-2xl p-4 text-left transition-all duration-200",
          !isUniversity
            ? "bg-[#2F49E2] text-white shadow-[0px_4px_12px_rgba(47,73,226,0.25)]"
            : "border border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/60",
        )}
        aria-pressed={!isUniversity}
      >
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors",
            !isUniversity ? "bg-white text-[#2F49E2]" : "bg-slate-100 text-slate-800",
          )}
        >
          <Code2 className="size-5" />
        </div>
        <div className="flex flex-col">
          <span
            className={cn(
              "font-sans text-sm font-bold tracking-tight",
              !isUniversity ? "text-white" : "text-slate-900",
            )}
          >
            Skill Courses
          </span>
          <span
            className={cn(
              "text-[11px] leading-tight font-medium",
              !isUniversity ? "text-blue-100" : "text-slate-700",
            )}
          >
            Extra skills to go beyond curriculum
          </span>
        </div>
      </button>
    </div>
  );
}
