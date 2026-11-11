"use client";

import { FluidArrowRight } from "@/utils/fluid_arrow";
import { CourseCard } from "./course-card";
import { MOCK_SKILL_COURSES } from "../data/mock-courses";
import type { Course } from "../types/course";

interface RecommendedCoursesSectionProps {
  onViewAll?: () => void;
  courses?: Course[];
}

/**
 * RecommendedCoursesSection matching Figma Node #338:6330 & #338:6231:
 * - Header with "Recommended for You" title, subtitle, and "View All" action
 * - 3-column grid of curated recommended courses
 */
export function RecommendedCoursesSection({
  onViewAll,
  courses = MOCK_SKILL_COURSES.slice(0, 3),
}: RecommendedCoursesSectionProps) {
  return (
    <section aria-label="Recommended for You" className="flex w-full flex-col gap-4">
      {/* Header Row (#338:6330) */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col">
          <h2 className="font-sans text-base sm:text-lg font-bold tracking-tight text-[#0F172A]">
            Recommended for You
          </h2>
          <p className="font-sans text-xs text-[#64748B]">
            Based on your current semester and career interests.
          </p>
        </div>

        <button
          type="button"
          onClick={onViewAll}
          className="group inline-flex items-center gap-1.5 self-start text-xs font-bold text-[#2563EB] hover:text-blue-700 transition-colors cursor-pointer sm:self-auto"
        >
          <span>View All</span>
          <FluidArrowRight size={14} strokeWidth={2.5} className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>

      {/* Recommended Courses Grid (#338:6231) */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => (
          <div key={course.id} className="flex justify-center">
            <CourseCard course={course} />
          </div>
        ))}
      </div>
    </section>
  );
}
