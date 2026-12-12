"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Play, Star } from "lucide-react";
import { COURSES_PATH } from "@/lib/routes";
import type { CourseDetailsDto } from "@/services/courses-api";

interface CourseHeroSectionProps {
  course: CourseDetailsDto;
}

function formatLearners(count: number): string {
  if (count >= 1000) {
    const val = (count / 1000).toFixed(1).replace(/\.0$/, "");
    return `${val}k`;
  }
  return count.toLocaleString("en-US");
}

export function CourseHeroSection({ course }: CourseHeroSectionProps) {
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);

  return (
    <section className="relative overflow-hidden border-b border-[#F1F5F9] bg-[#EEF2FF] dark:bg-card">
      <div className="mx-auto w-full max-w-[1360px] px-4 py-7 sm:px-8 lg:px-12 lg:py-9">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground"
        >
          <Link
            href={course.isUniversityCourse ? COURSES_PATH : `${COURSES_PATH}?tab=all`}
            className="transition-colors hover:text-brand-hover"
          >
            Courses
          </Link>
          <span aria-hidden="true" className="text-slate-400">
            ›
          </span>
          <span className="text-slate-500">
            {course.isUniversityCourse
              ? course.programmeName || course.universityName || "University Course"
              : course.category}
          </span>
          <span aria-hidden="true" className="text-slate-400">
            ›
          </span>
          <span className="line-clamp-1 font-semibold text-slate-800">
            {course.title.split(":")[0]}
          </span>
        </nav>

        <div className="mt-5 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left Hero Details (7 cols) */}
          <div className="flex flex-col lg:col-span-7">
            {/* Badges Row */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-brand px-3 py-1 text-[11px] font-semibold text-white shadow-2xs">
                {course.isUniversityCourse
                  ? course.universityName || course.programmeName || "University"
                  : course.category}
              </span>

              {course.badgeText && (
                <span className="inline-flex items-center rounded-full border border-status-success/25 bg-status-success-soft px-3 py-1 text-[11px] font-semibold text-status-success">
                  {course.badgeText}
                </span>
              )}

              <span className="inline-flex items-center rounded-full border border-border bg-card/90 px-3 py-1 text-[11px] font-medium text-ink-secondary">
                {course.totalHours}+ Hours
              </span>
            </div>

            {/* Course Title */}
            <h1 className="mt-4 font-sans text-2xl font-extrabold leading-[1.18] tracking-tight text-foreground sm:text-3xl lg:text-[34px]">
              {course.title}
            </h1>

            {/* Subtitle */}
            <p className="mt-3 max-w-xl font-sans text-sm leading-relaxed text-ink-secondary">
              {course.subtitle}
            </p>

            {/* Metadata Pill Cards Row */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5 text-xs font-medium text-ink-secondary">
              {(course.averageRating > 0 || course.totalLearners > 0) && (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-status-warning/40 bg-status-warning-soft px-3 py-1.5 shadow-2xs">
                  <Star className="size-3.5 fill-status-warning text-status-warning" />
                  <span className="font-bold text-slate-900">
                    {course.averageRating.toFixed(1)}
                  </span>
                  <span className="text-slate-600">
                    ({formatLearners(course.totalLearners)} learners)
                  </span>
                </div>
              )}

              {course.isUniversityCourse && course.courseCode && (
                <div className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 shadow-2xs">
                  <span className="font-bold text-blue-700">
                    {course.courseCode}
                  </span>
                </div>
              )}

              {course.isUniversityCourse && course.semester != null && (
                <div className="inline-flex items-center rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 shadow-2xs">
                  <span className="font-semibold text-slate-800">
                    Semester {course.semester}
                  </span>
                </div>
              )}

              {course.isUniversityCourse && course.credits != null && (
                <div className="inline-flex items-center rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 shadow-2xs">
                  <span className="font-semibold text-slate-800">
                    {course.credits} Credits
                  </span>
                </div>
              )}

              <div className="inline-flex items-center rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 shadow-2xs">
                <span className="font-semibold text-slate-800">
                  {course.difficultyLevel}
                </span>
              </div>

              <div className="inline-flex items-center rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 shadow-2xs">
                <span className="font-semibold text-slate-800">
                  {course.durationWeeks} Weeks
                </span>
              </div>

              {!course.isUniversityCourse && (
                <div className="inline-flex items-center rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 shadow-2xs">
                  <span className="font-semibold text-slate-800">Certificate</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Hero Course Preview / Thumbnail Card (5 cols) */}
          <div className="lg:col-span-5">
            <div className="relative flex aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/80 bg-slate-900 shadow-[0_14px_34px_rgba(15,23,42,0.16)]">
              {course.previewVideoUrl && isPlayingPreview ? (
                <video
                  src={course.previewVideoUrl}
                  poster={course.thumbnailUrl ?? undefined}
                  controls
                  autoPlay
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover"
                />
              ) : (
                <>
                  {course.thumbnailUrl ? (
                    <Image
                      src={course.thumbnailUrl}
                      alt={course.title}
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 460px"
                      className="object-cover object-center"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-br from-brand-deep to-brand"
                    />
                  )}

                  {/* Subtle Bottom Vignette & Caption */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/10"
                  />

                  {course.previewVideoUrl && (
                    <button
                      type="button"
                      onClick={() => setIsPlayingPreview(true)}
                      aria-label="Play course preview video"
                      className="group absolute inset-0 z-20 flex items-center justify-center cursor-pointer"
                    >
                      <span className="flex size-14 items-center justify-center rounded-full bg-white/95 text-brand shadow-lg transition-transform group-hover:scale-105 group-active:scale-95">
                        <Play className="size-6 fill-brand ml-0.5" />
                      </span>
                    </button>
                  )}

                  <div className="relative z-10 mt-auto flex w-full items-end justify-between p-4 text-left pointer-events-none">
                    <div>
                      <p className="text-xs font-bold text-white">
                        {course.category}
                      </p>
                      <p className="text-[11px] font-medium text-white/85">
                        {course.durationWeeks} Weeks • {course.totalHours}+ Hours
                        {course.previewVideoDuration
                          ? ` • ${course.previewVideoDuration}`
                          : ""}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
