"use client";

import { useEffect } from "react";
import { StudentPortalShell } from "@/components/layout/student-portal-shell";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { Skeleton } from "@/components/ui/skeleton";

export default function CourseDetailsLoading() {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  return (
    <StudentPortalShell showSidebar={false}>
      <SkeletonScreen
        label="Loading course details"
        className="flex w-full flex-col"
      >
        {/* 1. Hero Section Skeleton */}
        <div className="relative overflow-hidden border-b border-border bg-gradient-to-br from-brand-soft via-background to-brand-soft-20/40">
          <div className="mx-auto w-full max-w-[1360px] px-4 py-7 sm:px-8 lg:px-12 lg:py-9">
            {/* Breadcrumb Skeleton */}
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-16 rounded" />
              <span className="text-slate-300">›</span>
              <Skeleton className="h-4 w-28 rounded" />
              <span className="text-slate-300">›</span>
              <Skeleton className="h-4 w-40 rounded" />
            </div>

            {/* University Tag */}
            <div className="mt-4 flex items-center gap-2">
              <Skeleton className="size-6 rounded-full" />
              <Skeleton className="h-4 w-44 rounded-md" />
            </div>

            {/* Title & Tagline */}
            <Skeleton className="mt-3 h-8 w-3/4 max-w-2xl rounded-lg sm:h-10" />
            <Skeleton className="mt-2 h-4 w-1/2 max-w-xl rounded-md" />

            {/* Metadata Pills */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Skeleton className="h-7 w-28 rounded-full" />
              <Skeleton className="h-7 w-24 rounded-full" />
              <Skeleton className="h-7 w-24 rounded-full" />
              <Skeleton className="h-7 w-32 rounded-full" />
            </div>
          </div>
        </div>

        {/* 2. Sticky Tab Bar Skeleton */}
        <div className="border-b border-slate-200/80 bg-white/95 px-4 py-2.5 sm:px-8 lg:px-12">
          <div className="mx-auto flex max-w-[1360px] items-center gap-3 overflow-x-auto">
            {["Overview", "Curriculum", "Lab", "Career Outcomes", "Projects", "Instructor", "Reviews"].map(
              (tab) => (
                <Skeleton key={tab} className="h-8 w-24 shrink-0 rounded-lg" />
              ),
            )}
          </div>
        </div>

        {/* 3. Main 2-Column Content Grid */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-7 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
            {/* LEFT COLUMN (8 cols) */}
            <div className="flex flex-col gap-7 lg:col-span-8">
              {/* What You Will Learn Card */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                <Skeleton className="h-6 w-52 rounded-md" />
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <Skeleton className="size-4 shrink-0 rounded-full" />
                      <Skeleton className="h-4 w-full rounded" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Related Topics Pills */}
              <div className="flex flex-wrap items-center gap-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-7 w-20 rounded-full" />
                ))}
              </div>

              {/* Curriculum Accordion Card */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-6 w-44 rounded-md" />
                  <Skeleton className="h-4 w-32 rounded" />
                </div>
                <div className="mt-4 flex flex-col gap-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="flex h-14 items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4"
                    >
                      <div className="flex items-center gap-3">
                        <Skeleton className="size-4 rounded" />
                        <Skeleton className="h-4 w-48 rounded" />
                      </div>
                      <Skeleton className="h-4 w-16 rounded" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Promotional Banner */}
              <Skeleton className="h-32 w-full rounded-2xl" />

              {/* Career Outcomes & Projects */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                <Skeleton className="h-6 w-48 rounded-md" />
                <div className="mt-4 flex flex-col gap-3">
                  <Skeleton className="h-4 w-full rounded" />
                  <Skeleton className="h-4 w-5/6 rounded" />
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN (4 cols) */}
            <aside className="flex flex-col gap-6 lg:col-span-4">
              {/* Sticky Pricing / Enrollment Card */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                <Skeleton className="h-48 w-full rounded-xl" />
                <div className="mt-5 flex items-baseline justify-between">
                  <Skeleton className="h-8 w-24 rounded-md" />
                  <Skeleton className="h-4 w-16 rounded" />
                </div>
                <Skeleton className="mt-4 h-11 w-full rounded-xl" />
                <div className="mt-6 flex flex-col gap-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Skeleton className="size-4 rounded-full" />
                      <Skeleton className="h-3.5 w-40 rounded" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Instructor Card */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                <div className="flex items-center gap-3">
                  <Skeleton className="size-12 rounded-full" />
                  <div className="flex flex-col gap-1.5">
                    <Skeleton className="h-4 w-32 rounded" />
                    <Skeleton className="h-3 w-20 rounded" />
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </main>
      </SkeletonScreen>
    </StudentPortalShell>
  );
}
