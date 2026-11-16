"use client";

import Link from "next/link";
import { ChevronRight, Layers } from "lucide-react";
import type { CurrentCourse } from "../types/code-studio";
import { STUDENT_COURSES_PATH } from "@/lib/routes";

interface Props {
  courses: CurrentCourse[];
}

/**
 * Current Courses Card matching Figma Frame #452:1252 / Node #452:1614:
 * - List of enrolled university courses with assignments count, average score,
 * - Emerald progress bar, and chevron navigation
 * - Optimized width for 4-column span
 */
export function CurrentCoursesCard({ courses }: Props) {
  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 lg:rounded-[16px]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold tracking-tight text-[#0F172A] sm:text-lg">
          Current Courses
        </h2>
        <Link
          href={STUDENT_COURSES_PATH}
          className="text-xs font-semibold text-[#2F49E2] transition-colors hover:text-blue-800 hover:underline"
        >
          View All &rarr;
        </Link>
      </div>

      {/* Courses List */}
      <div className="flex flex-col divide-y divide-slate-100">
        {courses.map((course) => (
          <div
            key={course.id}
            className="group flex items-center justify-between py-3 first:pt-1 last:pb-1 cursor-pointer gap-2"
          >
            {/* Left: Icon & Title */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#2F49E2]">
                <Layers className="size-4.5" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-[#0F172A] group-hover:text-[#2F49E2] transition-colors truncate">
                  {course.title}
                </span>
                <span className="text-[11px] font-medium text-slate-500 truncate">
                  {course.assignmentsCount} Assignments &bull; {course.averageGrade}% Avg.
                </span>

                {/* Progress Bar */}
                <div className="mt-1.5 h-1.5 w-28 sm:w-32 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                    style={{ width: `${course.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Right: Chevron */}
            <ChevronRight className="size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5" />
          </div>
        ))}
      </div>
    </div>
  );
}
