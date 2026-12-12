"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, Loader2, Star } from "lucide-react";
import { comingSoon } from "@/lib/coming-soon";
import { COURSES_PATH } from "@/lib/routes";
import { useEnrollCourse } from "../hooks/use-courses";
import type { Course } from "../types/course";

interface Props {
  course: Course;
}

/**
 * Course Card matching Figma Node #403:148 ("card design for courses"):
 * 344px × 464px card with simulated graphical thumbnail, HINGLISH pill badge,
 * university logo and text, metadata pills (ratings, hours, lectures, level),
 * and "View Details" + "Enroll Now" action footer.
 */
export function CourseCard({ course }: Props) {
  const enrollMutation = useEnrollCourse();
  const isEnrolled = Boolean(course.isEnrolled || enrollMutation.isSuccess);
  const courseSlug = course.slug;

  const handleEnroll = () => {
    if (!courseSlug) {
      comingSoon("Course enrollment");
      return;
    }
    enrollMutation.mutate({ slug: courseSlug, title: course.title });
  };

  return (
    <div className="group flex h-[464px] w-full max-w-[344px] flex-col justify-between overflow-hidden rounded-[16px] bg-white shadow-[0px_2px_8px_0px_rgba(0,0,0,0.04)] transition-all duration-200 hover:-translate-y-1 hover:border-brand/50 hover:shadow-[0px_8px_24px_rgba(52,69,201,0.12)]">
      {/* Top Container (#403:149) */}
      <div className="flex flex-col">
        {/* Course Thumbnail (#403:172) - 192px Height */}
        <div
          className="relative h-[192px] w-full overflow-hidden bg-slate-200"
          style={{ background: course.thumbnailGradient || "linear-gradient(18deg, #7AB2D6, #B8DDF7)" }}
        >
          {course.thumbnailUrl ? (
            <Image
              src={course.thumbnailUrl}
              alt={course.title}
              fill
              sizes="(max-width: 768px) 100vw, 355px"
              className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex size-full items-center justify-center p-6 text-center">
              <span className="font-sans text-lg font-bold text-slate-800/80">{course.title}</span>
            </div>
          )}

          {/* Course Code Badge (University Courses) */}
          {course.courseCode && (
            <div className="absolute left-3.5 top-3.5 rounded-[4px] border border-slate-300 bg-white/95 px-2 py-0.5 shadow-2xs">
              <span className="font-sans text-[11px] font-bold uppercase tracking-[0.025em] text-brand">
                {course.courseCode}
              </span>
            </div>
          )}

          {/* Language Badge (#403:175 - #403:176) */}
          <div className="absolute right-3.5 top-3.5 rounded-[4px] border border-slate-300 bg-white px-2 py-0.5 shadow-2xs">
            <span className="font-sans text-[11px] font-bold uppercase tracking-[0.025em] text-slate-800">
              {course.language || "HINGLISH"}
            </span>
          </div>
        </div>

        {/* Content Details (#403:150 - #403:171) */}
        <div className="flex flex-col p-5 pt-3.5 pb-2">
          {/* Heading 3 (#403:151 - #403:152) */}
          {courseSlug ? (
            <Link
              href={`${COURSES_PATH}/${encodeURIComponent(courseSlug)}`}
              scroll={true}
              className="cursor-pointer"
            >
              <h3
                className="line-clamp-1 font-sans text-[17px] font-bold leading-[23.4px] text-slate-900 transition-colors hover:text-brand group-hover:text-brand"
                title={course.title}
              >
                {course.title}
              </h3>
            </Link>
          ) : (
            <h3
              className="line-clamp-1 font-sans text-[17px] font-bold leading-[23.4px] text-slate-900 transition-colors group-hover:text-brand"
              title={course.title}
            >
              {course.title}
            </h3>
          )}

          {/* Tagline (#403:153 - #403:154) */}
          <p className="mt-1 line-clamp-1 font-sans text-[12px] font-medium leading-[19.5px] text-slate-700">
            {course.tagline}
          </p>

          {/* University Tag (#403:155 - #403:157) */}
          <div className="mt-2.5 flex items-center gap-2.5">
            <div className="relative size-[33px] shrink-0 overflow-hidden rounded-[5px] border border-black/[0.08] bg-white p-0.5">
              <Image
                src={course.universityLogo || "/courses/university-logo.webp"}
                alt={course.universityName}
                width={30}
                height={30}
                className="size-full object-contain"
              />
            </div>
            <span className="font-sans text-[14px] font-semibold leading-[16px] text-slate-800 line-clamp-1">
              {course.universityName}
            </span>
          </div>

          {/* Metadata & Rating Badges (#403:158 - #403:171) */}
          <div className="mt-3 flex flex-col gap-1.5">
            {/* Row 1: Rating, Ratings count, Total hours */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {course.rating > 0 && (
                <>
                  {/* Rating Pill (#403:159 - #403:162) */}
                  <div className="flex h-[27px] items-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-[12px]">
                    <Star className="size-3.5 fill-status-warning text-status-warning" />
                    <span className="font-bold text-slate-900">{course.rating.toFixed(1)}</span>
                  </div>

                  {/* Ratings Count (#403:164 - #403:165) */}
                  <div className="flex h-[27px] items-center rounded-full border border-[#E5E7EB] bg-white px-2.5 text-[12px] font-semibold text-slate-800">
                    <span>{course.ratingsCount}</span>
                  </div>
                </>
              )}

              {/* Total Hours (#403:166 - #403:167) */}
              <div className="flex h-[27px] items-center rounded-full border border-[#E5E7EB] bg-white px-2.5 text-[12px] font-semibold text-slate-800">
                <span>{course.totalHours}</span>
              </div>
            </div>

            {/* Row 2: Level, Lectures */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Level (#403:170 - #403:171) */}
              <div className="flex h-[27px] items-center rounded-full border border-[#E5E7EB] bg-white px-2.5 text-[12px] font-semibold text-slate-800">
                <span>{course.level}</span>
              </div>

              {/* Lectures (#403:168 - #403:169) */}
              <div className="flex h-[27px] items-center rounded-full border border-[#E5E7EB] bg-white px-2.5 text-[12px] font-semibold text-slate-800">
                <span>{course.lecturesCount}</span>
              </div>

              {/* Credits (University Courses) */}
              {course.credits != null && (
                <div className="flex h-[27px] items-center rounded-full border border-blue-200 bg-blue-50/70 px-2.5 text-[12px] font-semibold text-blue-700">
                  <span>{course.credits} credits</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Price & Action Footer (#403:177 - #403:181) - 68px Height */}
      <div className="flex h-[68px] items-center justify-between border-t border-black/[0.06] px-5">
        {/* View Details Text Link (#403:178 - #403:179) */}
        {courseSlug ? (
          <Link
            href={`${COURSES_PATH}/${encodeURIComponent(courseSlug)}`}
            scroll={true}
            className={
              course.isUniversityCourse || course.semester > 0
                ? "flex h-[42px] w-full items-center justify-center rounded-[8px] border border-brand/30 bg-brand-soft/40 font-sans text-[14px] font-semibold text-brand transition-colors hover:bg-brand hover:text-white cursor-pointer"
                : "font-sans text-[14px] font-semibold text-brand underline underline-offset-2 transition-colors hover:text-brand-hover cursor-pointer"
            }
          >
            View Details
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => comingSoon("Course details")}
            className="font-sans text-[14px] font-semibold text-brand underline underline-offset-2 transition-colors hover:text-brand-hover cursor-pointer"
          >
            View Details
          </button>
        )}

        {/* Enroll Now / Enrolled CTA Button (#403:180 - #403:181) — SkillOS courses only */}
        {!(course.isUniversityCourse || course.semester > 0) && (
          isEnrolled ? (
            <button
              type="button"
              disabled
              className="flex h-[42px] w-[186px] items-center justify-center gap-1.5 rounded-[8px] bg-emerald-600 text-[14px] font-semibold text-white shadow-2xs cursor-default"
            >
              <Check className="size-4" />
              <span>Enrolled</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleEnroll}
              disabled={enrollMutation.isPending}
              className="flex h-[42px] w-[186px] items-center justify-center gap-1.5 rounded-[8px] bg-brand text-[14px] font-semibold text-white shadow-2xs transition-colors hover:bg-brand-light active:scale-[0.98] disabled:opacity-60 cursor-pointer"
            >
              {enrollMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Enrolling...</span>
                </>
              ) : (
                <span>Enroll Now</span>
              )}
            </button>
          )
        )}
      </div>
    </div>
  );
}
