"use client";

import Link from "next/link";
import { BookOpen, CalendarDays, Clock } from "lucide-react";
import type { CourseDetailsDto } from "@/services/courses-api";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { COURSES_PATH } from "@/lib/routes";

export function CourseHeroBanner({
  course,
  modulesCount,
  actions,
}: {
  course: CourseDetailsDto;
  modulesCount: number;
  actions?: React.ReactNode;
}) {
  return (
    <section className="relative w-full overflow-hidden bg-[#060913] text-white">
      {/* Dark navy/black/warm-accent diagonal-beam pattern */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(125deg, #050814 0%, #0d1738 42%, #080c1d 76%, #1f1108 100%)",
          }}
        />
        <div className="absolute -top-[35%] left-[6%] h-[180%] w-[160px] rotate-[22deg] bg-white/[0.045] blur-[2px]" />
        <div className="absolute -top-[30%] left-[20%] h-[180%] w-[64px] rotate-[22deg] bg-blue-300/[0.05]" />
        <div className="absolute -top-[40%] right-[12%] h-[190%] w-[180px] rotate-[22deg] bg-white/[0.04] blur-[2px]" />
        <div className="absolute -top-[35%] right-[4%] h-[180%] w-[44px] rotate-[22deg] bg-orange-300/[0.06]" />
        <div className="absolute -bottom-[40%] right-[20%] h-[130%] w-[36%] rounded-full bg-orange-500/15 blur-[80px]" />
        <div className="absolute -top-[35%] left-[-6%] h-[130%] w-[34%] rounded-full bg-blue-500/20 blur-[80px]" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-blue-500/20 via-white/10 to-orange-500/25" />
      </div>

      <div className="relative mx-auto flex w-full max-w-[1220px] flex-col gap-4 px-4 py-9 sm:px-6 sm:py-11 lg:pr-[390px]">
        <Breadcrumb>
          <BreadcrumbList className="text-[13px] font-semibold">
            <BreadcrumbItem>
              <BreadcrumbLink
                render={<Link href={COURSES_PATH} />}
                className="text-indigo-300 transition-colors hover:text-indigo-200"
              >
                Courses
              </BreadcrumbLink>
            </BreadcrumbItem>
            {course.semester != null && (
              <>
                <BreadcrumbSeparator className="text-slate-400" />
                <BreadcrumbItem>
                  <BreadcrumbLink
                    render={<Link href={COURSES_PATH} />}
                    className="text-indigo-300 transition-colors hover:text-indigo-200"
                  >
                    Semester {course.semester}
                  </BreadcrumbLink>
                </BreadcrumbItem>
              </>
            )}
            <BreadcrumbSeparator className="text-slate-400" />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-semibold text-indigo-200">
                {course.title}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <h1 className="m-0 max-w-[780px] text-[30px] leading-[1.18] font-bold tracking-tight text-white sm:text-[36px]">
          {course.title}
        </h1>

        {course.subtitle && (
          <p className="m-0 max-w-[740px] text-[16px] leading-[1.5] text-slate-200 sm:text-[17px]">
            {course.subtitle}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {course.courseCode && (
            <span className="inline-flex items-center rounded bg-[#c2e9eb] px-2.5 py-1 text-xs font-bold text-[#143638]">
              {course.courseCode}
            </span>
          )}
          {course.difficultyLevel && (
            <span className="inline-flex items-center rounded bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-900">
              {course.difficultyLevel}
            </span>
          )}
          {course.isUniversityCourse && course.credits != null && (
            <span className="inline-flex items-center rounded bg-white/15 px-2.5 py-1 text-xs font-semibold text-slate-100">
              {course.credits} credits
            </span>
          )}
        </div>

        {course.isUniversityCourse && (course.programmeName ?? course.category) && (
          <p className="m-0 text-sm text-slate-200">
            Program :{" "}
            <span className="font-medium decoration-indigo-300/60 underline-offset-2">
              {course.programmeName ?? course.category}
            </span>
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-slate-200">
          {course.durationWeeks > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-4 text-slate-300" aria-hidden="true" />
              {course.durationWeeks} weeks
            </span>
          )}
          {course.totalHours > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-4 text-slate-300" aria-hidden="true" />
              {course.totalHours} hours
            </span>
          )}
          {modulesCount > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="size-4 text-slate-300" aria-hidden="true" />
              {modulesCount} {modulesCount === 1 ? "module" : "modules"}
            </span>
          )}
        </div>

        {actions && <div className="pt-2">{actions}</div>}
      </div>
    </section>
  );
}
