"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { FluidArrowRight } from "@/components/ui/fluid-arrow";
import {
  useCourses,
  useEnrolledCourses,
  useUniversityCourses,
} from "@/features/courses/hooks/use-courses";
import {
  isUniversityStudentProfile,
  useOnboardingProfile,
} from "@/features/onboarding/data/queries";
import { COURSES_PATH, courseDetailsPath } from "@/lib/routes";
import type { CourseSummaryDto } from "@/services/courses-api";
import { cn } from "@/lib/utils";

type CourseTabId = "university" | "skillos" | "enrolled";

interface CoursesNavDropdownProps {
  active: boolean;
}

function CaretDownIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 10 6"
      fill="currentColor"
      aria-hidden="true"
      className={cn("h-1.5 w-2.5 shrink-0", className)}
    >
      <path d="M5 6L0 0h10L5 6z" />
    </svg>
  );
}

export function CoursesNavDropdown({ active }: CoursesNavDropdownProps) {
  const [open, setOpen] = useState(false);
  const [selectedTab, setSelectedTab] = useState<CourseTabId | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const profileQuery = useOnboardingProfile();
  const isUniversityStudent = isUniversityStudentProfile(profileQuery.data);

  // Lazy-fetch only when the dropdown has been opened at least once (or is currently open)
  const [hasOpened, setHasOpened] = useState(false);
  const shouldFetch = open || hasOpened;

  const universityQuery = useUniversityCourses(
    { page: 1, pageSize: 7 },
    shouldFetch && isUniversityStudent,
  );
  const skillOsQuery = useCourses({ page: 1, pageSize: 7 }, shouldFetch);
  const enrolledQuery = useEnrolledCourses(shouldFetch);

  const universityCourses: CourseSummaryDto[] = universityQuery.data?.items?.items ?? [];
  const skillOsCourses: CourseSummaryDto[] = skillOsQuery.data?.items ?? [];
  const enrolledCourses: CourseSummaryDto[] = enrolledQuery.data ?? [];

  const openDropdown = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setHasOpened(true);
    setOpen(true);
  };

  const scheduleClose = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, 140);
  };

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const tabs: {
    id: CourseTabId;
    label: string;
    description: string;
    count: number;
  }[] = [
    ...(isUniversityStudent
      ? [
          {
            id: "university" as const,
            label: "University",
            description:
              universityQuery.data?.programmeName ||
              "Your degree and semester courses assigned by your institution.",
            count: universityCourses.length,
          },
        ]
      : []),
    {
      id: "skillos",
      label: "SkillOS",
      description:
        "From beginner to job-ready. Explore curated career paths to grow faster.",
      count: skillOsCourses.length,
    },
    {
      id: "enrolled",
      label: "Enrolled",
      description: "Continue learning the courses you have already joined.",
      count: enrolledCourses.length,
    },
  ];

  const effectiveTab: CourseTabId =
    selectedTab && tabs.some((t) => t.id === selectedTab)
      ? selectedTab
      : tabs[0].id;

  const activeTabMeta = tabs.find((t) => t.id === effectiveTab) ?? tabs[0];

  const isLoading =
    effectiveTab === "university"
      ? universityQuery.isLoading
      : effectiveTab === "skillos"
        ? skillOsQuery.isLoading
        : enrolledQuery.isLoading;

  const list =
    effectiveTab === "university"
      ? universityCourses
      : effectiveTab === "skillos"
        ? skillOsCourses
        : enrolledCourses;

  const renderRightContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col gap-2 pt-1">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="h-10 animate-pulse rounded-sm bg-slate-100/80" />
          ))}
        </div>
      );
    }

    if (list.length === 0) {
      return (
        <div className="flex flex-1 min-h-[300px] flex-col items-center justify-center rounded-md border border-dashed border-slate-200 bg-slate-50/70 px-6 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No {activeTabMeta.label.toLowerCase()} courses yet
          </p>
          <p className="mt-1 max-w-[260px] text-xs text-slate-500">
            {effectiveTab === "university"
              ? "Your university courses will appear here once assigned."
              : "Explore the catalog to start learning something new."}
          </p>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-0.5">
        {list.slice(0, 7).map((course) => (
          <Link
            key={course.id}
            href={courseDetailsPath(course.slug)}
            onClick={() => setOpen(false)}
            className="group flex items-center justify-between gap-4 rounded-md px-2.5 py-3 transition-colors hover:bg-[#E6F4EF]/60"
          >
            <span className="truncate text-[13.5px] font-medium text-slate-700 transition-colors group-hover:text-[#0A4A3A]">
              {course.title}
            </span>
          </Link>
        ))}
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      className="relative flex items-center"
      onMouseEnter={openDropdown}
      onMouseLeave={scheduleClose}
    >
      <button
        type="button"
        onClick={() => {
          setHasOpened(true);
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        aria-haspopup="true"
        className={cn(
          "inline-flex cursor-pointer items-center gap-1.5 px-2 py-1.5 text-[14px] leading-none whitespace-nowrap transition-colors",
          active
            ? "font-semibold text-[#0A4A3A]"
            : open
              ? "font-medium text-[#0A4A3A]"
              : "font-medium text-slate-600 hover:text-[#0A4A3A]",
        )}
      >
        <span>Courses</span>
        <CaretDownIcon
          className={cn(
            "translate-y-[0.5px] transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Courses menu"
          className="absolute left-1/2 top-full z-50 -translate-x-1/4 pt-2.5"
        >
          <div className="w-[700px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-md bg-white shadow-[0_20px_50px_-10px_rgba(15,23,42,0.22)] animate-in fade-in-0 zoom-in-95 duration-150">
            <div className="grid min-h-[430px] grid-cols-[260px_1fr]">
              {/* Left Side: Category Tags */}
              <div className="flex flex-col gap-2 border-r border-slate-100 bg-[#FAFBFF] p-5">
                {tabs.map((tab) => {
                  const isSelected = effectiveTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onMouseEnter={() => setSelectedTab(tab.id)}
                      onClick={() => setSelectedTab(tab.id)}
                      className={cn(
                        "flex w-full cursor-pointer flex-col rounded-md px-3.5 py-3.5 text-left transition-colors",
                        isSelected
                          ? "bg-[#E6F4EF] text-[#0A4A3A]"
                          : "bg-transparent text-slate-700 hover:bg-white",
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span
                          className={cn(
                            "text-[13.5px] font-semibold leading-5",
                            isSelected ? "text-[#0A4A3A]" : "text-slate-900",
                          )}
                        >
                          {tab.label}
                        </span>
                        {shouldFetch && tab.count > 0 && (
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums",
                              isSelected
                                ? "bg-white/90 text-[#0A4A3A]"
                                : "bg-slate-200/70 text-slate-500",
                            )}
                          >
                            {tab.count}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-500">
                        {tab.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Right Side: Courses List */}
              <div className="flex min-w-0 flex-col p-6">
                <div className="mb-2.5 flex items-center justify-between px-2.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {activeTabMeta.label}
                  </span>
                  {shouldFetch && !isLoading && list.length > 0 && (
                    <span className="text-[11px] text-slate-400">
                      Showing {Math.min(list.length, 7)} of {list.length}
                    </span>
                  )}
                </div>
                {renderRightContent()}
              </div>
            </div>

            {/* Footer: Explore courses with inset dashed divider */}
            <div className="mx-5 border-t border-dashed border-slate-200 px-3.5 py-4">
              <div className="flex items-center justify-between">
                <Link
                  href={COURSES_PATH}
                  onClick={() => setOpen(false)}
                  className="group inline-flex items-center gap-2.5 text-[13px] font-semibold leading-none text-[#0A4A3A] transition-colors hover:text-[#083B2E]"
                >
                  <span>Explore courses</span>
                  <span className="flex size-6 items-center justify-center rounded-full bg-[#E6F4EF] text-[#0A4A3A] transition-transform duration-150 group-hover:translate-x-0.5">
                    <FluidArrowRight size={13} strokeWidth={2.2} />
                  </span>
                </Link>
                <span className="text-[11px] text-slate-400">
                  Full SkillOS catalog
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
