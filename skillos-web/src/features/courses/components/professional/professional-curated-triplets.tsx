"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Heart, Star, Users } from "lucide-react";
import { useCourses, useEnrolledCourses } from "../../hooks/use-courses";
import { courseDetailsPath } from "@/lib/routes";
import type { CourseSummaryDto } from "@/services/courses-api";

type DifficultyFilter = "All" | "Beginner" | "Intermediate" | "Advanced";

const DIFFICULTY_OPTIONS: DifficultyFilter[] = [
  "All",
  "Beginner",
  "Intermediate",
  "Advanced",
];

const CARD_GRADIENTS = [
  "from-blue-600 to-indigo-800",
  "from-indigo-600 to-purple-800",
  "from-violet-600 to-fuchsia-800",
  "from-blue-700 to-cyan-800",
];

interface CuratedSection {
  title: string;
  courses: CourseSummaryDto[];
}

/**
 * Curated Course Rows (Light Theme):
 * - Header with "Find your next course" + All / Beginner / Intermediate / Advanced filter pills
 * - 3 stacked sections: Most popular (2), New releases (3), Suggested AI courses (1)
 * - Same card UI as Explore our courses, using the alternate course banner.
 */
export function ProfessionalCuratedTriplets() {
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("All");
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set());

  const { data: coursesData, isLoading } = useCourses({
    page: 1,
    pageSize: 100,
    sortBy: "createdAt",
    sortDirection: "desc",
  });
  const { data: enrolledDtos = [] } = useEnrolledCourses();

  const enrolledCourseIds = useMemo(
    () => new Set(enrolledDtos.map((dto) => dto.id)),
    [enrolledDtos],
  );

  const toggleLike = (courseId: string) => {
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (next.has(courseId)) next.delete(courseId);
      else next.add(courseId);
      return next;
    });
  };

  const sections = useMemo<CuratedSection[]>(() => {
    const raw = coursesData?.items ?? [];
    const items =
      difficulty === "All"
        ? raw
        : raw.filter(
            (c) => c.difficultyLevel.toLowerCase() === difficulty.toLowerCase(),
          );

    if (items.length === 0) return [];

    const mostPopular = [...items]
      .sort(
        (a, b) =>
          Number(b.averageRating) - Number(a.averageRating) ||
          b.totalRatings - a.totalRatings,
      )
      .slice(0, 2);

    const newReleases = items.slice(0, 3);

    // const aiMatches = items.filter((c) =>
    //   c.category.toLowerCase().includes("artificial intelligence"),
    // );
    // const suggestedAi = (aiMatches.length > 0 ? aiMatches : items).slice(0, 1);

    return [
      { title: "Most popular", courses: mostPopular },
      { title: "New releases", courses: newReleases },
      // { title: "Suggested AI courses", courses: suggestedAi },
    ];
  }, [coursesData, difficulty]);

  if (isLoading) {
    return (
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-10 w-64 animate-pulse rounded-lg bg-slate-200/70" />
          <div className="h-9 w-72 animate-pulse rounded-full bg-slate-200/70" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[380px] animate-pulse rounded-2xl border border-slate-200 bg-slate-100/70"
            />
          ))}
        </div>
      </section>
    );
  }

  if ((coursesData?.items ?? []).length === 0) {
    return null;
  }

  return (
    <section aria-label="Curated courses" className="space-y-8">
      {/* Top Header + Difficulty Filter Pills */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#0D0F12] sm:text-[26px]">
            Find your next{" "}
            <span className="relative inline-block">
              course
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
          <p className="mt-2 text-sm text-slate-500">
            Structured, project-based courses taught by working engineers.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter by difficulty"
          className="flex flex-wrap items-center gap-2"
        >
          {DIFFICULTY_OPTIONS.map((opt) => {
            const active = difficulty === opt;
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={active}
                onClick={() => setDifficulty(opt)}
                className={`h-8 cursor-pointer rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#3546CA] bg-[#3546CA] text-white shadow-2xs"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0D0F12]"
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Curated Sections (2, 3, and 1 courses respectively) */}
      {sections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 py-10 text-center text-sm text-slate-500">
          No {difficulty.toLowerCase()} courses found. Try selecting another difficulty level.
        </div>
      ) : (
        <div className="space-y-9">
          {sections.map((section, sIdx) => (
            <div key={section.title} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-bold tracking-tight text-[#0D0F12]">
                  {section.title}
                </h3>
                {/* <Link
                  href="#explore-courses"
                  className="text-xs font-semibold text-[#3546CA] hover:underline"
                >
                  View all
                </Link> */}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {section.courses.map((course, idx) => {
                  const gradient =
                    CARD_GRADIENTS[(sIdx + idx) % CARD_GRADIENTS.length];
                  const detailsHref = courseDetailsPath(course.slug);
                  const rating = Number(course.averageRating || 0);
                  const lessonCount = course.totalLessons || course.totalModules;
                  const isFree =
                    course.discountedPrice === 0 && course.basePrice === 0;
                  const hasDiscount =
                    course.basePrice > course.discountedPrice;
                  const isLiked = likedIds.has(course.id);

                  return (
                    <div
                      key={course.id}
                      className="group flex min-h-[380px] flex-col justify-between overflow-hidden rounded-[16px] border border-slate-200 bg-white p-3 shadow-xs transition-all hover:border-[#3546CA] hover:shadow-md"
                    >
                      <div>
                        {/* Thumbnail Preview + Heart Like Button */}
                        <div
                          className={`relative flex h-[142px] w-full items-center justify-center overflow-hidden rounded-[10px] bg-gradient-to-br ${gradient}`}
                        >
                          <Link
                            href={detailsHref}
                            className="flex size-full items-center justify-center"
                          >
                            <Image
                              src={
                                course.thumbnailUrl ||
                                "/courses/default-course-banner-alt.jpg"
                              }
                              alt={course.title}
                              fill
                              sizes="(max-width: 768px) 100vw, 270px"
                              className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
                            />
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleLike(course.id)}
                            aria-pressed={isLiked}
                            aria-label={
                              isLiked
                                ? `Unlike ${course.title}`
                                : `Like ${course.title}`
                            }
                            className="absolute top-2.5 right-2.5 z-10 flex size-7 cursor-pointer items-center justify-center rounded-full bg-white/95 p-0 leading-none text-slate-600 shadow-xs transition-colors hover:bg-rose-50 hover:text-rose-500"
                          >
                            <Heart
                              className={`size-3.5 shrink-0 transition-colors ${
                                isLiked ? "fill-rose-500 text-rose-500" : ""
                              }`}
                            />
                          </button>
                        </div>

                        {/* Title */}
                        <Link href={detailsHref} className="block">
                          <h4 className="mt-3 line-clamp-2 text-[15px] leading-snug font-bold text-[#0D0F12] group-hover:text-[#3546CA]">
                            {course.title}
                          </h4>
                        </Link>

                        {/* Description */}
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                          {course.subtitle}
                        </p>

                        {/* Ratings, Stars & Hours Pills */}
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2 py-0.5 font-bold text-amber-800 tabular-nums">
                            <Star className="size-3 fill-amber-400 text-amber-400" />
                            {rating > 0 ? rating.toFixed(1) : "New"}
                          </span>
                          {course.totalRatings > 0 && (
                            <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 tabular-nums">
                              {course.totalRatings.toLocaleString("en-IN")} ratings
                            </span>
                          )}
                          {course.totalHours > 0 && (
                            <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 tabular-nums">
                              {course.totalHours} total hours
                            </span>
                          )}
                          {course.difficultyLevel && (
                            <span className="rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2 py-0.5 font-semibold text-[#3546CA]">
                              {course.difficultyLevel}
                            </span>
                          )}
                          {lessonCount > 0 && (
                            <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 tabular-nums">
                              {lessonCount}{" "}
                              {lessonCount === 1 ? "lecture" : "lectures"}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Price + Full-Width CTA */}
                      <div className="mt-3.5 space-y-2.5 border-t border-slate-100 pt-2.5">
                        <div className="flex items-center justify-between gap-2">
                          {isFree ? (
                            <span className="text-sm font-extrabold text-emerald-700">
                              Free
                            </span>
                          ) : (
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-sm font-extrabold tabular-nums text-[#0D0F12]">
                                ₹{course.discountedPrice.toLocaleString("en-IN")}
                              </span>
                              {hasDiscount && (
                                <span className="text-[11px] text-slate-400 line-through tabular-nums">
                                  ₹{course.basePrice.toLocaleString("en-IN")}
                                </span>
                              )}
                            </div>
                          )}
                          {course.totalLearners > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 tabular-nums">
                              <Users className="size-3 text-slate-400" />
                              {course.totalLearners.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>

                        {enrolledCourseIds.has(course.id) ? (
                          <button
                            type="button"
                            disabled
                            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] bg-emerald-600 text-sm font-semibold text-white shadow-xs cursor-default"
                          >
                            <Check className="size-4" />
                            <span>Enrolled</span>
                          </button>
                        ) : (
                          <Link
                            href={detailsHref}
                            className="flex h-10 w-full items-center justify-center rounded-[7px] bg-[#3546CA] text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#2836a5] cursor-pointer"
                          >
                            Start learning
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
