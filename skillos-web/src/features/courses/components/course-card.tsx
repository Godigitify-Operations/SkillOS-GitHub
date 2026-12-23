"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Heart, Star, Users } from "lucide-react";
import { comingSoon } from "@/lib/coming-soon";
import { COURSES_PATH } from "@/lib/routes";
import type { Course } from "../types/course";

interface Props {
  course: Course;
  fallbackThumbnailUrl?: string;
}

/**
 * Course Card matching Figma Node #403:148 ("card design for courses"):
 * 344px × 464px card with simulated graphical thumbnail, HINGLISH pill badge,
 * university logo and text, metadata pills (ratings, hours, lectures, level),
 * and "View Details" + "Enroll Now" action footer.
 */
export function CourseCard({
  course,
  fallbackThumbnailUrl = "/courses/default-course-banner-alt.jpg",
}: Props) {
  const [isLiked, setIsLiked] = useState(false);
  const isEnrolled = Boolean(course.isEnrolled);
  const courseSlug = course.slug;
  const detailsHref = courseSlug ? `${COURSES_PATH}/${encodeURIComponent(courseSlug)}` : null;
  const isUniversity = Boolean(course.isUniversityCourse || course.semester > 0);
  const basePrice = course.basePrice ?? 0;
  const discountedPrice = course.discountedPrice ?? 0;
  const isFree = basePrice === 0 && discountedPrice === 0;
  const hasDiscount = basePrice > discountedPrice;

  return (
    <div className="group flex h-full min-h-[380px] w-full flex-col justify-between overflow-hidden rounded-[16px] border border-slate-200 bg-white p-3 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3546CA] hover:shadow-md">
      {/* Top Container */}
      <div className="flex flex-col">
        {/* Course Thumbnail */}
        <div
          className="relative h-[142px] w-full overflow-hidden rounded-[10px] bg-slate-100"
          style={{ background: course.thumbnailGradient || "linear-gradient(135deg, #2563EB, #1E40AF)" }}
        >
          {detailsHref ? (
            <Link href={detailsHref} scroll={true} className="block size-full">
              <Image
                src={course.thumbnailUrl || fallbackThumbnailUrl}
                alt={course.title}
                fill
                sizes="(max-width: 768px) 100vw, 270px"
                className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
              />
            </Link>
          ) : (
            <Image
              src={course.thumbnailUrl || fallbackThumbnailUrl}
              alt={course.title}
              fill
              sizes="(max-width: 768px) 100vw, 270px"
              className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
            />
          )}

          {isUniversity ? (
            <>
              {/* Course Code Badge (University Courses) */}
              {course.courseCode && (
                <div className="pointer-events-none absolute left-2.5 top-2.5 rounded-[5px] border border-slate-200/90 bg-white/95 px-2 py-0.5 shadow-2xs">
                  <span className="font-sans text-[11px] font-bold uppercase tracking-[0.025em] text-[#3546CA]">
                    {course.courseCode}
                  </span>
                </div>
              )}

              {/* Language Badge (University Courses) */}
              <div className="pointer-events-none absolute right-2.5 top-2.5 rounded-[5px] border border-slate-200/90 bg-white/95 px-2 py-0.5 shadow-2xs">
                <span className="font-sans text-[11px] font-bold uppercase tracking-[0.025em] text-slate-700">
                  {course.language || "ENGLISH"}
                </span>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setIsLiked((prev) => !prev)}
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
          )}
        </div>

        {/* Content Details */}
        <div className="flex flex-col pt-3">
          {detailsHref ? (
            <Link href={detailsHref} scroll={true} className="block cursor-pointer">
              <h3
                className="line-clamp-2 font-sans text-[15px] font-bold leading-snug text-[#0D0F12] transition-colors group-hover:text-[#3546CA]"
                title={course.title}
              >
                {course.title}
              </h3>
            </Link>
          ) : (
            <h3
              className="line-clamp-2 font-sans text-[15px] font-bold leading-snug text-[#0D0F12] transition-colors group-hover:text-[#3546CA]"
              title={course.title}
            >
              {course.title}
            </h3>
          )}

          {/* Tagline */}
          {course.tagline && (
            <p className="mt-1.5 line-clamp-2 font-sans text-xs leading-relaxed text-slate-500">
              {course.tagline}
            </p>
          )}

          {/* University Row (University Courses only) */}
          {isUniversity && (
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <div className="relative size-[22px] shrink-0 overflow-hidden">
                  <Image
                    src={course.universityLogo || "/courses/university-logo.webp"}
                    alt={course.universityName}
                    width={22}
                    height={22}
                    className="size-full object-contain"
                  />
                </div>
                <span className="truncate font-sans text-[12.5px] font-semibold text-slate-800">
                  {course.universityName}
                </span>
              </div>
              {course.courseClassification && (
                <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  {course.courseClassification}
                </span>
              )}
            </div>
          )}

          {/* Metadata & Rating Pills */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2 py-0.5 font-bold text-amber-800 tabular-nums">
              <Star className="size-3 fill-amber-400 text-amber-400" />
              {course.rating > 0 ? course.rating.toFixed(1) : "New"}
            </span>

            {course.rating > 0 && course.ratingsCount && (
              <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 tabular-nums">
                {course.ratingsCount}
              </span>
            )}

            {course.totalHours && (
              <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 tabular-nums">
                {course.totalHours}
              </span>
            )}

            {course.level && (
              <span className="rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2 py-0.5 font-semibold text-[#3546CA]">
                {course.level}
              </span>
            )}

            {course.lecturesCount && (
              <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 tabular-nums">
                {course.lecturesCount}
              </span>
            )}

            {isUniversity && course.credits != null && (
              <span className="rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 tabular-nums">
                {course.credits} credits
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Price + Action Footer */}
      <div className="mt-3.5 space-y-2.5 border-t border-slate-100 pt-2.5">
        {!isUniversity && (
          <div className="flex items-center justify-between gap-2">
            {isFree ? (
              <span className="text-sm font-extrabold text-emerald-700">Free</span>
            ) : (
              <div className="flex items-baseline gap-1.5">
                <span className="text-sm font-extrabold tabular-nums text-[#0D0F12]">
                  ₹{discountedPrice.toLocaleString("en-IN")}
                </span>
                {hasDiscount && (
                  <span className="text-[11px] text-slate-400 line-through tabular-nums">
                    ₹{basePrice.toLocaleString("en-IN")}
                  </span>
                )}
              </div>
            )}
            {(course.totalLearners ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 tabular-nums">
                <Users className="size-3 text-slate-400" />
                {course.totalLearners!.toLocaleString("en-IN")}
              </span>
            )}
          </div>
        )}

        {!isUniversity && isEnrolled ? (
          <button
            type="button"
            disabled
            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] bg-emerald-600 text-sm font-semibold text-white shadow-xs cursor-default"
          >
            <Check className="size-4" />
            <span>Enrolled</span>
          </button>
        ) : detailsHref ? (
          <Link
            href={detailsHref}
            scroll={true}
            className="flex h-10 w-full items-center justify-center rounded-[7px] bg-[#3546CA] font-sans text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#2836a5] cursor-pointer"
          >
            Start learning
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => comingSoon("Course details")}
            className="flex h-10 w-full items-center justify-center rounded-[7px] bg-[#3546CA] font-sans text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#2836a5] cursor-pointer"
          >
            Start learning
          </button>
        )}
      </div>
    </div>
  );
}
