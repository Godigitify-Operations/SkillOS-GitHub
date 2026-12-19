"use client";

import { CourseCard } from "./course-card";
import type { Course } from "../types/course";

interface RecommendedCoursesSectionProps {
  onViewAll?: () => void;
  courses: Course[];
}

/**
 * RecommendedCoursesSection matching Figma Node #338:6330 & #338:6231:
 * - Header with "Recommended for You" title and subtitle
 * - 4-column grid of curated recommended courses
 */
export function RecommendedCoursesSection({
  courses,
}: RecommendedCoursesSectionProps) {
  return (
    <section aria-label="Recommended for You" className="flex w-full flex-col gap-4">
      {/* Header Row (#338:6330) */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col">
          <h2 className="font-sans text-xl font-bold tracking-tight text-[#0D0F12] sm:text-2xl">
            Recommended for{" "}
            <span className="relative inline-block">
              You
              <svg
                viewBox="0 0 120 12"
                fill="none"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1.5 left-0 h-2.5 w-full -rotate-2 text-orange-500"
              >
                <path
                  d="M2 10C38 3.5 82 2 118 6.5"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h2>
          <p className="mt-1.5 font-sans text-xs text-slate-500">
            Based on your current semester and career interests.
          </p>
        </div>
      </div>

      {/* Recommended Courses Grid (#338:6231) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {courses.map((course) => (
          <CourseCard
            key={course.id}
            course={course}
            fallbackThumbnailUrl="/courses/default-course-banner.jpg"
          />
        ))}
      </div>
    </section>
  );
}
