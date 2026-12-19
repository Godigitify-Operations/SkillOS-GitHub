"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { FluidArrowRight } from "@/utils/fluid_arrow";
import { courseDetailsPath } from "@/lib/routes";
import { useLearningProgressSummary, useUniversityCourses } from "../hooks/use-courses";

/**
 * AcademicSemesterProgress:
 * Displays the learner's enrolled university programme and real-time semester
 * course completion progress from the backend.
 */
export function AcademicSemesterProgress() {
  const [showAllCourses, setShowAllCourses] = useState(false);
  const { data: universityData } = useUniversityCourses({ page: 1, pageSize: 50 });
  const { data: summary } = useLearningProgressSummary();

  const universityName = universityData?.universityName || "Your University";
  const universityLogo = universityData?.universityLogoUrl || "/courses/university-logo.webp";
  const programmeName = universityData?.programmeName || "Enrolled Programme";
  const semesterNumber = universityData?.allowedSemester ?? 1;

  const courses =
    summary?.semesterCourses && summary.semesterCourses.length > 0
      ? summary.semesterCourses
      : (universityData?.items?.items ?? []).map((item) => ({
          programmeCourseId: item.id,
          slug: item.slug,
          title: item.title,
          courseCode: item.courseCode,
          status: "Pending" as const,
        }));

  const totalCount = courses.length;
  const completedCount = summary?.completedSemesterCourses ?? 0;
  const completionPercent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const scrollToCourses = () => {
    const target = document.getElementById("course-listings-section");
    target?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="flex w-full flex-col gap-5">
      {/* Header Row */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col">
          <h2 className="font-sans text-xl font-bold tracking-tight text-[#0D0F12] sm:text-2xl">
            Your Programs &amp;{" "}
            <span className="relative inline-block">
              Semesters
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
          <p className="mt-1.5 font-sans text-xs font-medium text-slate-600">
            Quick access to your enrolled programme and semester-wise courses.
          </p>
        </div>
      </div>

      {/* Grid */}
      <div className="grid w-full grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column: Active Programme Card (5 cols) */}
        <div className="flex flex-col gap-3 lg:col-span-5">
          <button
            type="button"
            onClick={scrollToCourses}
            className="group relative flex items-center justify-between overflow-hidden rounded-[16px] border-2 border-[#3546CA]/25 bg-white p-4 text-left shadow-[0px_2px_8px_rgba(226,232,240,0.5)] transition-all hover:border-[#3546CA]/50 hover:shadow-md cursor-pointer"
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#EEF2FF]/60 to-transparent" />

            <div className="relative z-10 flex items-center gap-3.5">
              <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-black/[0.08] bg-white p-1 shadow-2xs">
                <Image
                  src={universityLogo}
                  alt={universityName}
                  width={34}
                  height={34}
                  className="size-full object-contain"
                />
              </div>

              <div className="flex flex-col">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-sans text-xs font-bold leading-snug text-slate-900">
                    {programmeName}
                  </h4>
                  <span className="rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2 py-0.5 font-sans text-[9px] font-bold text-[#3546CA] shadow-2xs">
                    Current
                  </span>
                </div>
                <span className="mt-0.5 font-sans text-[11px] font-semibold text-slate-600">
                  {universityName}
                </span>
              </div>
            </div>

            <ChevronRight className="relative z-10 size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#3546CA]" />
          </button>
        </div>

        {/* Right Column: Current Semester Ledger Card (7 cols) */}
        <div className="flex flex-col justify-between rounded-[20px] border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div>
            {/* Compact Header + Single Progress Bar */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <h3 className="font-sans text-sm font-bold text-[#0D0F12]">
                  Semester {semesterNumber}
                </h3>
                <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 font-sans text-[11px] font-semibold text-[#3546CA] tabular-nums">
                  {completedCount} / {totalCount}{" "}
                  {totalCount === 1 ? "course" : "courses"}
                </span>
              </div>
              <span className="font-sans text-xs font-bold text-[#3546CA] tabular-nums">
                {completionPercent}% complete
              </span>
            </div>

            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#3546CA] transition-all duration-300"
                style={{ width: `${completionPercent}%` }}
              />
            </div>

            {/* Clean Divider-Separated Course Rows */}
            {courses.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No courses assigned to Semester {semesterNumber} yet.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {(showAllCourses ? courses : courses.slice(0, 4)).map((course) => {
                  const isCompleted = course.status === "Completed";
                  const isInProgress = course.status === "In Progress";

                  return (
                    <Link
                      key={course.programmeCourseId}
                      href={courseDetailsPath(course.slug)}
                      className="group flex items-center justify-between gap-3 py-2.5 transition-colors hover:bg-slate-50/70 -mx-2 px-2 rounded-lg"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {course.courseCode && (
                          <span className="w-[82px] shrink-0 font-mono text-[11px] font-semibold uppercase text-slate-500 group-hover:text-[#3546CA]">
                            {course.courseCode}
                          </span>
                        )}
                        <span className="truncate font-sans text-[13px] font-medium text-[#0D0F12] group-hover:text-[#3546CA]">
                          {course.title}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 font-sans text-[11px] font-semibold ${
                            isCompleted
                              ? "text-emerald-600"
                              : isInProgress
                                ? "text-[#3546CA]"
                                : "text-slate-400"
                          }`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${
                              isCompleted
                                ? "bg-emerald-500"
                                : isInProgress
                                  ? "bg-[#3546CA]"
                                  : "bg-slate-300"
                            }`}
                          />
                          {isCompleted ? "Completed" : isInProgress ? "In Progress" : "Not started"}
                        </span>
                        <ChevronRight className="size-3.5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#3546CA]" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="font-sans text-[11px] text-slate-500 tabular-nums">
              {totalCount > 4
                ? `Showing ${showAllCourses ? totalCount : 4} of ${totalCount} courses`
                : `${totalCount} ${totalCount === 1 ? "course" : "courses"} total`}
            </span>
            {totalCount > 4 && (
              <button
                type="button"
                onClick={() => setShowAllCourses((prev) => !prev)}
                className="group inline-flex items-center gap-1.5 font-sans text-xs font-bold text-[#3546CA] transition-colors hover:text-[#2836a5] cursor-pointer"
              >
                <span>{showAllCourses ? "Show less" : `Show all ${totalCount} courses`}</span>
                <FluidArrowRight
                  size={14}
                  strokeWidth={2.5}
                  className={`size-3.5 transition-transform ${showAllCourses ? "-rotate-90" : "group-hover:translate-x-0.5"}`}
                />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
