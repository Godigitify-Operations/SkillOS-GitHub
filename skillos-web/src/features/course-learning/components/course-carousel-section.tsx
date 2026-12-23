"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CourseSummaryDto, UniversityCourseSummaryDto } from "@/services/courses-api";
import { CourseCard } from "@/features/courses/components/course-card";
import type { Course } from "@/features/courses/types/course";

function normalizeLevel(level: string | undefined): Course["level"] {
  const lower = (level ?? "").toLowerCase();
  if (lower.includes("beginner")) return "Beginner";
  if (lower.includes("intermediate")) return "Intermediate";
  if (lower.includes("advanced")) return "Advanced";
  return "All Levels";
}

export function toCourseCardModel(
  dto: CourseSummaryDto | UniversityCourseSummaryDto,
  isUniversity: boolean,
  universityName?: string,
): Course {
  const uni = dto as Partial<UniversityCourseSummaryDto>;
  return {
    id: dto.id,
    slug: dto.slug,
    title: dto.title,
    tagline: dto.subtitle ?? "",
    universityName: isUniversity ? (universityName || "University") : "SkillOS",
    isUniversityCourse: isUniversity,
    courseCode: uni.courseCode,
    courseClassification: uni.courseClassification ?? null,
    credits: uni.credits ?? null,
    semester: uni.semester ?? 0,
    rating: dto.averageRating ?? 0,
    ratingsCount: dto.totalRatings > 0 ? String(dto.totalRatings) : "0",
    totalHours: dto.totalHours > 0 ? `${dto.totalHours}h` : "",
    lecturesCount: dto.totalLessons > 0 ? `${dto.totalLessons} lessons` : "",
    level: normalizeLevel(dto.difficultyLevel),
    language: dto.language ?? "English",
    thumbnailUrl: dto.thumbnailUrl ?? undefined,
    category: dto.category ?? "",
    basePrice: dto.basePrice,
    discountedPrice: dto.discountedPrice,
    totalLearners: dto.totalLearners,
    totalRatings: dto.totalRatings,
  };
}

export function CourseCarouselSection({
  titlePrefix,
  titleHighlight,
  highlightClass = "text-orange-500",
  subtitle,
  courses,
  fallbackThumbnailUrl,
  logoUrl,
  logoAlt,
}: {
  titlePrefix: string;
  titleHighlight: string;
  highlightClass?: string;
  subtitle: string;
  courses: Course[];
  fallbackThumbnailUrl: string;
  logoUrl?: string | null;
  logoAlt?: string;
}) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;

    const update = () => {
      setCanScrollLeft(el.scrollLeft > 4);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };

    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [courses.length]);

  if (courses.length === 0) return null;

  const scroll = (dir: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" });
  };

  const fullTitle = `${titlePrefix} ${titleHighlight}`;

  return (
    <section aria-label={fullTitle} className="flex w-full flex-col gap-5">
      <div>
        <div className="flex items-center gap-3">
          {logoUrl && (
            <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200/80 bg-white p-1 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoUrl}
                alt={logoAlt || "Institute logo"}
                className="h-full w-full object-contain"
              />
            </div>
          )}
          <h2 className="m-0 text-[22px] font-bold tracking-tight text-slate-900 sm:text-[24px]">
            {titlePrefix}{" "}
            <span className="relative inline-block">
              {titleHighlight}
              <svg
                viewBox="0 0 120 12"
                fill="none"
                preserveAspectRatio="none"
                aria-hidden="true"
                className={`pointer-events-none absolute -bottom-1.5 left-0 h-2.5 w-full -rotate-2 ${highlightClass}`}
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
        </div>
        <p className="mt-2.5 mb-0 text-[13px] text-slate-500">{subtitle}</p>
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label={`Scroll ${fullTitle} left`}
          aria-hidden={!canScrollLeft}
          tabIndex={canScrollLeft ? 0 : -1}
          className={`absolute top-1/2 -left-4 z-10 hidden size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.22)] transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 sm:flex ${
            canScrollLeft ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>

        <div
          ref={railRef}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {courses.map((item) => (
            <div
              key={item.id}
              className="w-[85%] shrink-0 snap-start sm:w-[calc((100%-16px)/2)] md:w-[calc((100%-32px)/3)] lg:w-[calc((100%-48px)/4)]"
            >
              <CourseCard course={item} fallbackThumbnailUrl={fallbackThumbnailUrl} />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label={`Scroll ${fullTitle} right`}
          aria-hidden={!canScrollRight}
          tabIndex={canScrollRight ? 0 : -1}
          className={`absolute top-1/2 -right-4 z-10 hidden size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.22)] transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 sm:flex ${
            canScrollRight ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
