"use client";

import Link from "next/link";
import { Bookmark, ChevronRight } from "lucide-react";
import { FluidArrowRight } from "@/components/ui/fluid-arrow";
import type { BookmarkedCourse } from "../../types/professional-dashboard";
import { COURSES_PATH } from "@/lib/routes";

interface Props {
  courses: BookmarkedCourse[];
}

export function SavedCoursesCard({ courses }: Props) {
  const course = courses[0];

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-[#DEE3FA] bg-[#FFF7E6] p-5 shadow-xs transition-shadow hover:shadow-[0_6px_22px_-14px_rgba(245,158,11,0.25)] sm:p-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F9B621] text-white shadow-xs">
            <Bookmark className="size-4.5" />
          </div>
          <div>
            <h2 className="font-heading text-base font-bold text-[#0D1538]">
              Saved Courses
            </h2>
            <p className="text-xs text-[#785E2B]">Bookmarked for later</p>
          </div>
        </div>

        <Link
          href={COURSES_PATH}
          className="group inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#3546CA] hover:underline"
        >
          <span>View All</span>
          <FluidArrowRight
            size={13}
            strokeWidth={2.2}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      </div>

      {/* Course Item */}
      {course ? (
        <Link
          href={course.href || COURSES_PATH}
          className="group mt-5 flex w-full items-center justify-between gap-3 rounded-xl border border-[#F3E4C2] bg-white/90 p-3.5 text-left shadow-2xs transition-colors hover:border-[#F9B621]/60 hover:bg-white"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#FFF4DE] text-[#D97706]">
              <Bookmark className="size-4.5" />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="truncate font-heading text-xs sm:text-sm font-semibold text-[#0D1538] group-hover:text-[#B45309]">
                {course.title}
              </h3>
              <p className="text-xs text-[#5E6789] tabular-nums">
                {course.lessonsCount > 0 ? `${course.lessonsCount} lessons · ` : ""}
                {course.durationHours} hours
              </p>
            </div>
          </div>

          <ChevronRight className="size-4.5 shrink-0 text-amber-500/70 transition-transform group-hover:translate-x-0.5 group-hover:text-[#B45309]" />
        </Link>
      ) : (
        <div className="mt-5 flex h-20 items-center justify-center rounded-xl border border-dashed border-[#F3E4C2] bg-white/70 text-xs text-[#785E2B]">
          No bookmarked courses
        </div>
      )}
    </div>
  );
}

