"use client";

import { useState, useMemo, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Terminal,
  Database,
  Cloud,
  Shield,
  Cpu,
  Layers,
  Users,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCourses, useEnrolledCourses } from "../../hooks/use-courses";
import { courseDetailsPath } from "@/lib/routes";
import { getErrorMessage } from "@/services/errors";

const CARD_GRADIENTS = [
  "from-blue-600 to-indigo-800",
  "from-indigo-600 to-purple-800",
  "from-violet-600 to-fuchsia-800",
  "from-blue-700 to-cyan-800",
  "from-cyan-600 to-blue-800",
  "from-teal-600 to-emerald-800",
  "from-slate-700 to-zinc-900",
  "from-amber-600 to-orange-800",
];

/**
 * Category chips matching CourseCategory enum values formatted by
 * CourseMediaHelper.FormatCategory in SkillOS.Api (tbl_courses_detail).
 */
export const CATEGORIES = [
  { id: "all", label: "All", icon: Layers },
  { id: "Artificial Intelligence", label: "Artificial Intelligence", icon: Sparkles },
  { id: "Data Science", label: "Data Science", icon: Database },
  { id: "Full Stack Development", label: "Full Stack Development", icon: Terminal },
  { id: "Cloud & DevOps", label: "Cloud & DevOps", icon: Cloud },
  { id: "Cyber Security", label: "Cyber Security", icon: Shield },
  { id: "System Design", label: "System Design", icon: Cpu },
] as const;

interface ProfessionalCategoriesSectionProps {
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  headerActions?: ReactNode;
}

/**
 * Working Professional Category Explorer & Grid
 * Backed by live published courses from GET /api/courses (tbl_courses_detail).
 */
export function ProfessionalCategoriesSection({
  searchQuery = "",
  onSearchChange,
  headerActions,
}: ProfessionalCategoriesSectionProps) {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [startIndex, setStartIndex] = useState(0);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set());

  const toggleLike = (courseId: string) => {
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (next.has(courseId)) next.delete(courseId);
      else next.add(courseId);
      return next;
    });
  };

  const { data: coursesData, isLoading, isError, error } = useCourses({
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

  const allCourses = useMemo(() => coursesData?.items ?? [], [coursesData]);

  // Filter courses by backend category and search query
  const filteredCourses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allCourses.filter((course) => {
      const matchesCategory =
        activeCategory === "all" ||
        course.category.toLowerCase() === activeCategory.toLowerCase();
      const matchesSearch =
        query.length === 0 ||
        course.title.toLowerCase().includes(query) ||
        course.subtitle.toLowerCase().includes(query) ||
        (course.instructorName ?? "").toLowerCase().includes(query) ||
        course.category.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [allCourses, activeCategory, searchQuery]);

  const VISIBLE_COUNT = 4;
  const maxStartIndex = Math.max(0, filteredCourses.length - VISIBLE_COUNT);
  const safeStartIndex = Math.min(startIndex, maxStartIndex);
  const canPrev = safeStartIndex > 0;
  const canNext = safeStartIndex < maxStartIndex;

  const activeCategoryObj =
    CATEGORIES.find((c) => c.id === activeCategory) ?? CATEGORIES[0];

  return (
    <section id="explore-courses" className="space-y-6">
      {/* Centered Heading & Subheading */}
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-2xl font-bold tracking-tight text-[#0D0F12] sm:text-3xl">
          Explore our{" "}
          <span className="relative inline-block">
            courses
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
        <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
          Explore our complete collection of programming roadmaps designed to help you master various
          technologies and concepts.
        </p>
      </div>

      {/* Toolbar: Mode Switcher + Compact Search + Category Filter Dropdown */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>{headerActions}</div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onSearchChange && (
            <div className="relative w-full sm:w-60">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  setStartIndex(0);
                }}
                placeholder="Search courses..."
                aria-label="Search courses"
                className="h-9 w-full rounded-full border border-slate-200 bg-slate-50/80 pr-3.5 pl-9 text-xs text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#3546CA] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#3546CA]/15"
              />
            </div>
          )}

          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              suppressHydrationWarning
              aria-label="Filter courses by category"
              className="group inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-[#3546CA] hover:text-[#3546CA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3546CA]/20"
            >
              <SlidersHorizontal className="size-3.5 text-slate-500 group-hover:text-[#3546CA]" aria-hidden="true" />
              <span>{activeCategory === "all" ? "Filter" : activeCategoryObj.label}</span>
              <svg
                viewBox="0 0 10 6"
                className="h-1.5 w-2.5 shrink-0 text-slate-500 transition-transform duration-150 group-hover:text-[#3546CA] group-aria-[expanded=true]:rotate-180"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M0 0.5L5 5.5L10 0.5H0Z" />
              </svg>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              sideOffset={8}
              className="w-60 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-lg"
            >
              {CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat.id;
                const Icon = cat.icon;
                return (
                  <DropdownMenuItem
                    key={cat.id}
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setStartIndex(0);
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium ${
                      isActive
                        ? "bg-[#EEF2FF] font-semibold text-[#3546CA]"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{cat.label}</span>
                    </span>
                    {isActive && <Check className="size-3.5 shrink-0 text-[#3546CA]" />}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Courses Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[380px] animate-pulse rounded-[16px] border border-[#C1CBDB] bg-white/80"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-red-200 bg-red-50/50 py-12 text-center">
          <p className="text-sm font-semibold text-slate-800">
            Unable to load courses
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {getErrorMessage(error, "Please check your connection and try again.")}
          </p>
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center">
          <BookOpen className="size-10 text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            No courses found in this category
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try selecting another category or clearing your search filter.
          </p>
        </div>
      ) : (
        <div className="relative">
          {canPrev && (
            <button
              type="button"
              onClick={() => setStartIndex((i) => Math.max(0, i - 1))}
              aria-label="Previous course"
              className="hidden lg:flex absolute -left-5 top-1/2 z-10 size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md transition-colors hover:border-[#3546CA] hover:text-[#3546CA]"
            >
              <ChevronLeft className="size-4" />
            </button>
          )}

          <div className="overflow-x-auto lg:overflow-hidden">
            <div
              className="flex gap-4 transition-transform duration-300 ease-out"
              style={{
                transform: `translateX(calc(-${safeStartIndex} * ((100% + 16px) / 4)))`,
              }}
            >
              {filteredCourses.map((course, idx) => {
                const gradient = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];
                const detailsHref = courseDetailsPath(course.slug);
                const rating = Number(course.averageRating || 0);
                const lessonCount = course.totalLessons || course.totalModules;
                const isFree = course.discountedPrice === 0 && course.basePrice === 0;
                const hasDiscount = course.basePrice > course.discountedPrice;
                const isLiked = likedIds.has(course.id);

                return (
                  <div
                    key={course.id}
                    className="group flex min-h-[380px] w-[270px] shrink-0 flex-col justify-between overflow-hidden rounded-[16px] border border-slate-200 bg-white p-3 shadow-xs transition-all hover:border-[#3546CA] hover:shadow-md lg:w-[calc((100%-48px)/4)]"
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
                            src={course.thumbnailUrl || "/courses/default-course-banner.jpg"}
                            alt={course.title}
                            fill
                            sizes="270px"
                            className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
                          />
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleLike(course.id)}
                          aria-pressed={isLiked}
                          aria-label={isLiked ? `Unlike ${course.title}` : `Like ${course.title}`}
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
                        <h3 className="mt-3 line-clamp-2 text-[15px] leading-snug font-bold text-[#0D0F12] group-hover:text-[#3546CA]">
                          {course.title}
                        </h3>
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
                            {lessonCount} {lessonCount === 1 ? "lecture" : "lectures"}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Price + Full-Width CTA */}
                    <div className="mt-3.5 space-y-2.5 border-t border-slate-100 pt-2.5">
                      <div className="flex items-center justify-between gap-2">
                        {isFree ? (
                          <span className="text-sm font-extrabold text-emerald-700">Free</span>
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

          {canNext && (
            <button
              type="button"
              onClick={() => setStartIndex((i) => Math.min(maxStartIndex, i + 1))}
              aria-label="Next course"
              className="hidden lg:flex absolute -right-5 top-1/2 z-10 size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md transition-colors hover:border-[#3546CA] hover:text-[#3546CA]"
            >
              <ChevronRight className="size-4" />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
