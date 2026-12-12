"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Star,
  BookOpen,
  Check,
  Sparkles,
  Terminal,
  Database,
  Cloud,
  Shield,
  Cpu,
  Layers,
} from "lucide-react";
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
}

/**
 * Working Professional Category Explorer & Grid
 * Backed by live published courses from GET /api/courses (tbl_courses_detail).
 */
export function ProfessionalCategoriesSection({
  searchQuery = "",
}: ProfessionalCategoriesSectionProps) {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [showAll, setShowAll] = useState<boolean>(false);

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

  const displayedCourses = showAll
    ? filteredCourses
    : filteredCourses.slice(0, 8);

  return (
    <section id="explore-courses" className="space-y-8">
      {/* Title */}
      <div className="text-center">
        <h2 className="text-2xl font-semibold tracking-tight text-[#0D0F12] sm:text-3xl">
          Explore categories
        </h2>
      </div>

      {/* Category Pills — single line */}
      <div className="flex flex-nowrap items-center justify-start gap-2 overflow-x-auto pb-1 lg:justify-center">
        {CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id;
          const Icon = cat.icon;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveCategory(cat.id);
                setShowAll(false);
              }}
              className={`inline-flex h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-medium transition-all cursor-pointer sm:text-[13px] ${
                isActive
                  ? "bg-[#3546CA] text-white shadow-xs"
                  : "border border-[#D4D4D4] bg-[#F2F2F2] text-[#0D0F12] hover:bg-[#EAEAEA]"
              }`}
            >
              <Icon className="size-3.5 shrink-0" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Courses Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[340px] animate-pulse rounded-[16px] border border-[#C1CBDB] bg-white/80"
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
      ) : displayedCourses.length === 0 ? (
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
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {displayedCourses.map((course, idx) => {
            const partner = course.instructorName || "Techlearns Academy";
            const gradient = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];
            const rating = Number(course.averageRating || 0);
            const detailsHref = courseDetailsPath(course.slug);

            return (
              <div
                key={course.id}
                className="group flex flex-col justify-between overflow-hidden rounded-[16px] border border-[#C1CBDB] bg-white p-2.5 shadow-xs transition-all hover:border-[#3546CA] hover:shadow-md"
              >
                <div>
                  {/* Thumbnail Preview */}
                  <div
                    className={`relative flex h-[130px] w-full items-center justify-center overflow-hidden rounded-[8px] bg-gradient-to-br ${gradient}`}
                  >
                    {course.thumbnailUrl ? (
                      <Image
                        src={course.thumbnailUrl}
                        alt={course.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 280px"
                        className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <span className="px-3 text-center font-mono text-xs font-bold tracking-wider text-white/90 uppercase">
                        {course.category || "Techlearns Course"}
                      </span>
                    )}
                    {course.badgeText && (
                      <span className="absolute top-2 right-2 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-slate-900 shadow-xs">
                        {course.badgeText}
                      </span>
                    )}
                  </div>

                  {/* Partner Row */}
                  <div className="mt-3 flex items-center gap-2 px-1">
                    <div className="flex size-[18px] shrink-0 items-center justify-center rounded-[4px] border border-[#C1CBDB] bg-slate-100 text-[10px] font-bold text-[#3546CA]">
                      {partner.charAt(0)}
                    </div>
                    <span className="truncate text-xs font-semibold text-[#0D0F12]">
                      {partner}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="mt-2 line-clamp-2 px-1 text-sm sm:text-[15px] font-semibold text-[#0D0F12] group-hover:text-[#3546CA] leading-snug">
                    {course.title}
                  </h3>

                  {/* Rating & Level Row */}
                  <div className="mt-1.5 flex items-center gap-1 px-1 text-xs text-[#48546E]">
                    {rating > 0 && (
                      <>
                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                        <span className="font-semibold text-slate-800">
                          {rating.toFixed(1)}
                        </span>
                        <span>({course.totalRatings}) ·</span>
                      </>
                    )}
                    <span>{course.difficultyLevel || "Course"}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-4 space-y-2">
                  <Link
                    href={detailsHref}
                    className="block text-center text-xs font-semibold text-[#3546CA] underline decoration-[#3546CA]/50 hover:decoration-[#3546CA]"
                  >
                    View Details
                  </Link>

                  {enrolledCourseIds.has(course.id) ? (
                    <button
                      type="button"
                      disabled
                      className="flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] bg-emerald-600 text-xs font-semibold text-white shadow-xs cursor-default"
                    >
                      <Check className="size-3.5" />
                      <span>Enrolled</span>
                    </button>
                  ) : (
                    <Link
                      href={detailsHref}
                      className="flex h-10 w-full items-center justify-center rounded-[10px] bg-[#E4E9FE] text-xs font-semibold text-[#3546CA] transition-all hover:bg-[#3546CA] hover:text-white cursor-pointer shadow-xs"
                    >
                      Enroll Now
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* View All Button */}
      {filteredCourses.length > 8 && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="flex h-11 w-[231px] items-center justify-center rounded-[12px] bg-[#3546CA] text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#2836a5] cursor-pointer"
          >
            {showAll ? "Show Less" : "View All"}
          </button>
        </div>
      )}
    </section>
  );
}
