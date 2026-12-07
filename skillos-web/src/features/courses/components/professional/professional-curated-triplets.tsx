"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star, Flame, Sparkles, Brain, ArrowUpRight } from "lucide-react";
import { useCourses } from "../../hooks/use-courses";
import { courseDetailsPath } from "@/lib/routes";
import type { CourseSummaryDto } from "@/services/courses-api";

const CARD_GRADIENTS = [
  "from-blue-600 to-indigo-700",
  "from-indigo-600 to-blue-800",
  "from-sky-600 to-indigo-700",
];

interface CuratedColumn {
  title: string;
  bgColor: string;
  icon: typeof Flame;
  courses: CourseSummaryDto[];
}

/**
 * Curated Triplet Columns
 * Matches Figma Node #314:4583 (Most Popular: #D1D9FD, New Courses: #EFE4FD, Suggested AI Courses: #FEF6E6)
 * Backed by live courses from GET /api/courses (tbl_courses_detail).
 */
export function ProfessionalCuratedTriplets() {
  const { data: coursesData, isLoading } = useCourses({
    page: 1,
    pageSize: 100,
    sortBy: "createdAt",
    sortDirection: "desc",
  });

  const columns = useMemo<CuratedColumn[]>(() => {
    const items = coursesData?.items ?? [];
    if (items.length === 0) return [];

    const mostPopular = [...items]
      .sort((a, b) => Number(b.averageRating) - Number(a.averageRating) || b.totalRatings - a.totalRatings)
      .slice(0, 3);

    const newCourses = items.slice(0, 3);

    const aiCourses = items
      .filter((c) => c.category.toLowerCase() === "artificial intelligence")
      .slice(0, 3);
    const suggestedAi = aiCourses.length > 0 ? aiCourses : items.slice(0, 3);

    return [
      {
        title: "Most Popular",
        bgColor: "bg-[#D1D9FD]",
        icon: Flame,
        courses: mostPopular,
      },
      {
        title: "New Courses",
        bgColor: "bg-[#EFE4FD]",
        icon: Sparkles,
        courses: newCourses,
      },
      {
        title: "Suggested AI Courses",
        bgColor: "bg-[#FEF6E6]",
        icon: Brain,
        courses: suggestedAi,
      },
    ];
  }, [coursesData]);

  if (isLoading) {
    return (
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="h-[334px] animate-pulse rounded-lg bg-slate-200/70"
          />
        ))}
      </section>
    );
  }

  if (columns.length === 0) {
    return null;
  }

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {columns.map((column) => {
        const Icon = column.icon;

        return (
          <div
            key={column.title}
            className={`flex min-h-[334px] flex-col justify-between rounded-lg ${column.bgColor} p-4 shadow-xs`}
          >
            {/* Header */}
            <div className="flex items-center gap-2 pb-3">
              <Icon className="size-5 text-slate-800" />
              <h3 className="text-base font-semibold text-[#0D0F12]">
                {column.title}
              </h3>
            </div>

            {/* Up to 3 Course Cards */}
            <div className="space-y-2.5">
              {column.courses.map((course, idx) => {
                const rating = Number(course.averageRating || 0);
                return (
                  <div
                    key={course.id}
                    className="flex h-[84px] items-center gap-3 rounded-lg bg-white p-2 shadow-2xs transition-all hover:shadow-xs"
                  >
                    {/* Thumbnail 68x68 */}
                    <div
                      className={`relative flex size-[68px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br ${CARD_GRADIENTS[idx % CARD_GRADIENTS.length]}`}
                    >
                      {course.thumbnailUrl ? (
                        <Image
                          src={course.thumbnailUrl}
                          alt={course.title}
                          fill
                          sizes="68px"
                          className="object-cover object-center"
                        />
                      ) : (
                        <span className="font-mono text-[9px] font-bold text-white/90 uppercase">
                          Course
                        </span>
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                      <div className="flex items-start justify-between gap-1">
                        <h4 className="line-clamp-1 text-sm font-semibold text-[#0D0F12]">
                          {course.title}
                        </h4>
                        {rating > 0 && (
                          <div className="flex shrink-0 items-center gap-0.5 text-xs text-[#48546E]">
                            <Star className="size-3 fill-amber-400 text-amber-400" />
                            <span className="font-medium">{rating.toFixed(1)}</span>
                          </div>
                        )}
                      </div>

                      <Link
                        href={courseDetailsPath(course.slug)}
                        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#0056D2] hover:underline"
                      >
                        <span>View Details</span>
                        <ArrowUpRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}
