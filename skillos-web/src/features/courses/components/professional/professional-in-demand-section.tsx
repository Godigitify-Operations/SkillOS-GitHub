"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Loader2, Star } from "lucide-react";
import { useCourses, useEnrollCourse, useEnrolledCourses } from "../../hooks/use-courses";
import { courseDetailsPath } from "@/lib/routes";

const CARD_GRADIENTS = [
  "from-emerald-600 to-teal-800",
  "from-teal-600 to-cyan-800",
  "from-emerald-700 to-green-900",
  "from-teal-700 to-emerald-900",
];

/**
 * In-Demand Career Courses Section
 * Matches Figma Frame #314:5362
 * Backed by live courses from GET /api/courses (tbl_courses_detail).
 */
export function ProfessionalInDemandSection() {
  const { data: coursesData, isLoading } = useCourses({
    page: 1,
    pageSize: 100,
    sortBy: "createdAt",
    sortDirection: "desc",
  });
  const { data: enrolledDtos = [] } = useEnrolledCourses();
  const enrollMutation = useEnrollCourse();

  const enrolledCourseIds = useMemo(
    () => new Set(enrolledDtos.map((dto) => dto.id)),
    [enrolledDtos],
  );

  const inDemandCourses = useMemo(() => {
    const items = coursesData?.items ?? [];
    return [...items]
      .sort((a, b) => b.totalLearners - a.totalLearners || Number(b.averageRating) - Number(a.averageRating))
      .slice(0, 4);
  }, [coursesData]);

  if (!isLoading && inDemandCourses.length === 0) {
    return null;
  }

  return (
    <section className="-mx-4 sm:-mx-8 border-y border-[#149D4B]/20 bg-[#159E4B]/[0.17] py-10 sm:py-12 px-4 sm:px-8">
      {/* Title */}
      <div className="text-center">
        <h2 className="text-2xl font-semibold tracking-tight text-[#0D0F12] sm:text-[30px] sm:leading-tight">
          Get job-ready for an in-demand career Courses
        </h2>
      </div>

      {/* 4 Cards Grid */}
      {isLoading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[340px] animate-pulse rounded-[16px] border border-[#C1CBDB] bg-white/80"
            />
          ))}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {inDemandCourses.map((course, idx) => {
            const partner = course.instructorName || "Techlearns Academy";
            const rating = Number(course.averageRating || 0);
            const detailsHref = courseDetailsPath(course.slug);

            return (
              <div
                key={course.id}
                className="group flex flex-col justify-between overflow-hidden rounded-[16px] border border-[#C1CBDB] bg-white p-2.5 shadow-xs transition-all hover:border-[#149D4B] hover:shadow-md"
              >
                <div>
                  {/* Preview Thumbnail */}
                  <div
                    className={`relative flex h-[130px] w-full items-center justify-center overflow-hidden rounded-[8px] bg-gradient-to-br ${CARD_GRADIENTS[idx % CARD_GRADIENTS.length]}`}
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
                        {course.category || "Career Path"}
                      </span>
                    )}
                  </div>

                  {/* Partner */}
                  <div className="mt-3 flex items-center gap-2 px-1">
                    <div className="flex size-[18px] shrink-0 items-center justify-center rounded-[4px] border border-emerald-200 bg-emerald-50 text-[10px] font-bold text-[#149D4B]">
                      {partner.charAt(0)}
                    </div>
                    <span className="truncate text-xs font-semibold text-[#0D0F12]">
                      {partner}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="mt-2 line-clamp-2 px-1 text-sm sm:text-[15px] font-semibold text-[#0D0F12] group-hover:text-[#149D4B] leading-snug">
                    {course.title}
                  </h3>

                  {/* Rating */}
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

                {/* Actions */}
                <div className="mt-4 space-y-2">
                  <Link
                    href={detailsHref}
                    className="block text-center text-xs font-semibold text-[#149D4B] underline decoration-[#149D4B]/50 hover:decoration-[#149D4B]"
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
                    <button
                      type="button"
                      disabled={
                        enrollMutation.isPending &&
                        enrollMutation.variables?.slug === course.slug
                      }
                      onClick={() =>
                        enrollMutation.mutate({
                          slug: course.slug,
                          title: course.title,
                        })
                      }
                      className="flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] bg-[#149D4B] text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#0f803c] disabled:opacity-60 cursor-pointer active:scale-95"
                    >
                      {enrollMutation.isPending &&
                      enrollMutation.variables?.slug === course.slug ? (
                        <>
                          <Loader2 className="size-3.5 animate-spin" />
                          <span>Enrolling...</span>
                        </>
                      ) : (
                        <span>Enroll Now</span>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
