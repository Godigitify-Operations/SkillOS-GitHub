"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { CourseDetailsDto, CourseSummaryDto } from "@/services/courses-api";
import { Button } from "@/components/ui/button";
import { COURSES_PATH } from "@/lib/routes";
import { FluidArrowRight } from "@/utils/fluid_arrow";

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function FloatingCourseCard({
  course,
  recommended,
  ctaLabel = "View Course",
  onCtaClick,
  isCtaPending = false,
}: {
  course: CourseDetailsDto;
  recommended: CourseSummaryDto | undefined;
  ctaLabel?: string;
  onCtaClick?: () => void;
  isCtaPending?: boolean;
}) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 120);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const item = recommended;
  if (!item) return null;

  const imgSrc = item.thumbnailUrl || course.thumbnailUrl || "/courses/default-course-banner.jpg";
  const ribbonText = (item.badgeText?.trim() || "RECOMMENDED").slice(0, 14);
  const price = item.discountedPrice > 0 ? item.discountedPrice : item.basePrice;
  const hasDiscount = item.basePrice > 0 && item.discountedPrice > 0 && item.discountedPrice < item.basePrice;
  const discountPct = hasDiscount
    ? Math.round(((item.basePrice - item.discountedPrice) / item.basePrice) * 100)
    : 0;

  return (
    <div className="lg:sticky lg:top-10">
      <div
        className={`relative z-30 rounded-xl border border-slate-200/90 bg-white transition-shadow duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          scrolled
            ? "shadow-[0_22px_50px_-14px_rgba(15,23,42,0.28)]"
            : "shadow-[0_14px_38px_-14px_rgba(15,23,42,0.22)]"
        }`}
      >
        {/* Folded 3D swallowtail ribbon */}
        <div className="pointer-events-none absolute -top-2 -left-[7px] z-20 select-none">
          <div
            className="relative flex h-[28px] items-center bg-gradient-to-r from-[#ea580c] to-[#f97316] pl-4 pr-6 text-[11px] font-bold tracking-wider text-white uppercase shadow-[0_3px_10px_-2px_rgba(234,88,12,0.45)]"
            style={{
              borderTopLeftRadius: "6px",
              clipPath: "polygon(0 0, 100% 0, calc(100% - 10px) 50%, 100% 100%, 0 100%)",
            }}
          >
            {ribbonText}
          </div>
          <div
            className="h-0 w-0"
            style={{
              borderTop: "7px solid #9a3412",
              borderLeft: "7px solid transparent",
            }}
          />
        </div>

        {/* Course thumbnail */}
        <div className="p-3 pb-0 pt-3.5">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imgSrc}
              alt={item.title}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-3.5 p-4 pt-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="m-0 line-clamp-2 text-[17px] leading-snug font-bold text-slate-900">
                {item.title}
              </h2>
              {item.category && (
                <p className="m-0 mt-0.5 text-xs font-medium text-slate-500">
                  {item.category}
                </p>
              )}
            </div>
            {item.difficultyLevel && (
              <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                {item.difficultyLevel}
              </span>
            )}
          </div>

          {/* Compact 3-cell course stats strip — smoothly revealed when scrolled down */}
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              scrolled ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="overflow-hidden">
              <div
                className={`grid grid-cols-3 divide-x divide-slate-200/70 rounded-lg border border-slate-100 bg-slate-50/90 py-2.5 text-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  scrolled ? "translate-y-0" : "-translate-y-1.5"
                }`}
              >
                <div className="px-2">
                  <div className="text-[13px] font-bold text-slate-900 tabular-nums">
                    {item.totalHours > 0
                      ? `${item.totalHours}h`
                      : item.durationWeeks > 0
                        ? `${item.durationWeeks}w`
                        : "—"}
                  </div>
                  <div className="text-[10.5px] font-medium text-slate-500">
                    {item.durationWeeks > 0 ? `${item.durationWeeks} weeks` : "Duration"}
                  </div>
                </div>
                <div className="px-2">
                  <div className="text-[13px] font-bold text-slate-900 tabular-nums">
                    {item.totalLessons > 0 ? item.totalLessons : item.totalModules}
                  </div>
                  <div className="text-[10.5px] font-medium text-slate-500">
                    {item.totalLessons > 0
                      ? item.totalLessons === 1
                        ? "Lesson"
                        : "Lessons"
                      : item.totalModules === 1
                        ? "Module"
                        : "Modules"}
                  </div>
                </div>
                <div className="px-2">
                  <div className="truncate text-[13px] font-bold text-slate-900 capitalize">
                    {(item.language || "English").toLowerCase()}
                  </div>
                  <div className="text-[10.5px] font-medium text-slate-500">Language</div>
                </div>
              </div>
            </div>
          </div>

          <div className="h-px w-full bg-slate-100" />

          {/* Price / discount row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              {price > 0 ? (
                <>
                  <span className="text-[19px] font-bold text-[#4f59df] tabular-nums">
                    {formatInr(price)}
                  </span>
                  {hasDiscount && (
                    <span className="text-[13px] font-medium text-slate-400 line-through tabular-nums">
                      {formatInr(item.basePrice)}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-[19px] font-bold text-[#4f59df]">Free</span>
              )}
            </div>

            <span
              className="inline-flex items-center gap-1.5 bg-[#e6f7ee] py-1 pl-4 pr-3 text-[11px] font-semibold text-[#157347]"
              style={{
                borderTopRightRadius: "4px",
                borderBottomRightRadius: "4px",
                clipPath: "polygon(9px 0, 100% 0, 100% 100%, 9px 100%, 0 50%)",
              }}
            >
              <span className="size-1.5 rounded-full bg-[#157347]" aria-hidden="true" />
              {hasDiscount ? `${discountPct}% off` : "SkillOS Course"}
            </span>
          </div>

          {onCtaClick ? (
            <Button
              size="lg"
              disabled={isCtaPending}
              onClick={onCtaClick}
              className="group/cta h-11 w-full rounded-md bg-[#4f59df] text-sm font-semibold text-white transition-colors hover:bg-[#414bc7]"
            >
              <span>{isCtaPending ? "Enrolling..." : ctaLabel}</span>
              <FluidArrowRight
                size={18}
                strokeWidth={2.2}
                className="transition-transform duration-200 ease-out group-hover/cta:translate-x-1"
              />
            </Button>
          ) : (
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href={`${COURSES_PATH}/${item.slug}`} />}
              className="group/cta h-11 w-full rounded-md bg-[#4f59df] text-sm font-semibold text-white transition-colors hover:bg-[#414bc7]"
            >
              <span>{ctaLabel}</span>
              <FluidArrowRight
                size={18}
                strokeWidth={2.2}
                className="transition-transform duration-200 ease-out group-hover/cta:translate-x-1"
              />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
