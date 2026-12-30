"use client";

import { useEffect } from "react";
import { LearnerShell } from "@/components/layout/learner-shell";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { Skeleton } from "@/components/ui/skeleton";

export default function CourseDetailsLoading() {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  return (
    <LearnerShell fullWidth noPadding>
      <SkeletonScreen label="Loading course" className="flex flex-col pb-12">
        <div className="mx-auto w-full max-w-[1300px] px-4 pt-10 sm:px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-12">
            {/* Main Column */}
            <div className="flex min-w-0 flex-col gap-5">
              {/* Hero Banner */}
              <div className="relative overflow-hidden rounded-2xl bg-[#10261F] p-6 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <Skeleton className="size-12 shrink-0 rounded-xl bg-white/15" />
                  <div className="ml-auto flex flex-wrap items-center gap-2">
                    <Skeleton className="h-7 w-32 rounded-full bg-white/15" />
                    <Skeleton className="h-7 w-24 rounded-full bg-white/15" />
                  </div>
                </div>
                <Skeleton className="mt-4 h-7 w-3/4 max-w-xl rounded-lg bg-white/20 sm:h-8" />
                <Skeleton className="mt-2.5 h-4 w-2/3 max-w-lg rounded bg-white/15" />
                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2.5">
                  <Skeleton className="h-4 w-24 rounded bg-white/15" />
                  <Skeleton className="h-4 w-20 rounded bg-white/15" />
                  <Skeleton className="h-4 w-28 rounded bg-white/15" />
                  <Skeleton className="h-4 w-24 rounded bg-white/15" />
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                  <Skeleton className="h-7 w-28 rounded-lg bg-white/20" />
                  <Skeleton className="h-10 w-36 rounded-lg bg-white/25" />
                </div>
              </div>

              {/* Tabs Bar */}
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                {[92, 64, 102, 88, 72, 118].map((w, idx) => (
                  <Skeleton
                    key={idx}
                    className="h-9 rounded-lg"
                    style={{ width: `${w}px` }}
                  />
                ))}
              </div>

              {/* Section Header */}
              <div className="flex items-center justify-between pt-1">
                <div className="space-y-2">
                  <Skeleton className="h-5 w-44 rounded-md" />
                  <Skeleton className="h-3.5 w-64 rounded-md" />
                </div>
                <Skeleton className="h-8 w-28 rounded-lg" />
              </div>

              {/* Unit 1 — Expanded Roadmap */}
              <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
                <div className="flex items-start justify-between gap-4 px-6 py-5">
                  <div className="flex flex-1 items-start gap-5">
                    <Skeleton className="size-12 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2.5 pt-0.5">
                      <Skeleton className="h-5 w-60 max-w-[70%] rounded-md" />
                      <Skeleton className="h-3.5 w-72 max-w-[85%] rounded-md" />
                      <div className="flex items-center gap-3 pt-1">
                        <Skeleton className="h-1.5 w-36 rounded-full" />
                        <Skeleton className="h-3 w-20 rounded-md" />
                      </div>
                    </div>
                  </div>
                  <Skeleton className="mt-1.5 size-5 shrink-0 rounded-md" />
                </div>

                <div className="flex flex-col gap-4 px-6 pt-1 pb-6">
                  {[3, 2].map((rows, blockIdx) => (
                    <div key={blockIdx} className="flex items-stretch gap-4">
                      <div className="hidden w-12 shrink-0 flex-col items-center sm:flex">
                        <Skeleton className="size-11 shrink-0 rounded-full" />
                        {blockIdx === 0 && (
                          <Skeleton className="mt-1.5 w-7 flex-1 rounded-sm opacity-60" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 overflow-hidden rounded-xl border border-[#D5ECE3] bg-[#F4FAF7]">
                        <div className="flex items-center justify-between gap-3 border-b border-[#E0F0E9] px-5 py-3.5">
                          <div className="space-y-1.5">
                            <Skeleton className="h-4 w-32 rounded-md" />
                            <Skeleton className="h-3 w-44 rounded-md" />
                          </div>
                          <Skeleton className="h-8 w-20 rounded-lg" />
                        </div>
                        <div className="space-y-3 px-5 py-3.5">
                          {Array.from({ length: rows }).map((_, rowIdx) => (
                            <div key={rowIdx} className="flex items-center justify-between gap-4">
                              <Skeleton className="h-3.5 w-64 max-w-[70%] rounded-md" />
                              <Skeleton className="h-3 w-14 shrink-0 rounded-md" />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Units 2 & 3 — Collapsed */}
              {[1, 2].map((idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-4 rounded-xl border border-slate-200/90 bg-white px-6 py-5"
                >
                  <div className="flex flex-1 items-start gap-5">
                    <Skeleton className="size-12 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2.5 pt-0.5">
                      <Skeleton className="h-5 w-52 max-w-[65%] rounded-md" />
                      <Skeleton className="h-3.5 w-64 max-w-[80%] rounded-md" />
                      <div className="flex items-center gap-3 pt-1">
                        <Skeleton className="h-1.5 w-36 rounded-full" />
                        <Skeleton className="h-3 w-20 rounded-md" />
                      </div>
                    </div>
                  </div>
                  <Skeleton className="mt-1.5 size-5 shrink-0 rounded-md" />
                </div>
              ))}
            </div>

            {/* Right Sidebar */}
            <aside className="flex flex-col gap-5">
              {/* Certificate Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-5 w-36 rounded-md" />
                  <Skeleton className="h-5 w-24 rounded-full" />
                </div>
                <Skeleton className="mt-4 h-36 w-full rounded-xl" />
                <Skeleton className="mt-4 h-3.5 w-full rounded" />
                <Skeleton className="mt-1.5 h-3.5 w-4/5 rounded" />
                <div className="mt-4 flex flex-wrap gap-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="size-7 rounded-lg" />
                  ))}
                </div>
              </div>

              {/* Testimonial Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="size-4 rounded" />
                  ))}
                </div>
                <Skeleton className="mt-3 h-3.5 w-full rounded" />
                <Skeleton className="mt-1.5 h-3.5 w-11/12 rounded" />
                <Skeleton className="mt-1.5 h-3.5 w-3/4 rounded" />
                <div className="mt-4 flex items-center gap-3">
                  <Skeleton className="size-9 rounded-full" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-3.5 w-28 rounded" />
                    <Skeleton className="h-3 w-20 rounded" />
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </SkeletonScreen>
    </LearnerShell>
  );
}
