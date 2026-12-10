"use client";

import Link from "next/link";
import { toast } from "sonner";
import { Bookmark, ChevronRight, ArrowRight } from "lucide-react";
import type { BookmarkedCourse } from "../../types/professional-dashboard";
import { COURSES_PATH } from "@/lib/routes";

interface Props {
  courses: BookmarkedCourse[];
}

export function SavedCoursesCard({ courses }: Props) {
  const course = courses[0];

  return (
    <div className="flex h-full flex-col justify-between rounded-3xl border border-[#E2E8F0] bg-[#FFF7E6] p-5 shadow-xs sm:p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#F9B621] text-white shadow-xs">
            <Bookmark className="size-5" />
          </div>
          <h2 className="font-heading text-base font-bold text-[#0F172A] sm:text-lg">
            Saved courses & bookmarks
          </h2>
        </div>

        <Link
          href={COURSES_PATH}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#3749E8] hover:underline"
        >
          <span>View All</span>
          <ArrowRight className="size-3" />
        </Link>
      </div>

      {/* Course Item matching Figma row #959:547 */}
      {course ? (
        <button
          type="button"
          onClick={() => toast.info("Bookmarked courses coming soon", { description: "It's on the way." })}
          className="mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-[#BEBEBE] bg-[#F8FAFC] p-3.5 text-left transition-all hover:bg-white cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-[#CCCCCC] text-slate-700">
              <Bookmark className="size-6 text-slate-600 fill-slate-600" />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="truncate font-heading text-xs sm:text-sm font-bold text-[#0F172A]">
                {course.title}
              </h3>
              <p className="text-xs text-[#64748B]">
                {course.lessonsCount} lessons · {course.durationHours} hours
              </p>
            </div>
          </div>

          <ChevronRight className="size-5 shrink-0 text-slate-400" />
        </button>
      ) : (
        <div className="mt-4 flex h-20 items-center justify-center rounded-2xl border border-dashed border-slate-200 text-xs text-slate-400">
          No bookmarked courses
        </div>
      )}
    </div>
  );
}

