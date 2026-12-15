"use client";

import { useEffect } from "react";
import { LearnerShell } from "@/components/layout/learner-shell";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function CourseDetailsLoading() {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  return (
    <LearnerShell>
      <SkeletonScreen label="Loading course" className="flex flex-col gap-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-16 rounded" />
          <Skeleton className="size-3.5 rounded" />
          <Skeleton className="h-4 w-24 rounded" />
          <Skeleton className="size-3.5 rounded" />
          <Skeleton className="h-4 w-44 rounded" />
        </div>

        {/* Hero Card */}
        <Card className="flex-row flex-wrap items-center gap-6 rounded-2xl p-6">
          <div className="flex min-w-0 flex-[999_1_460px] flex-col gap-3.5">
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-32 rounded-full" />
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <Skeleton className="h-9 w-3/4 max-w-xl rounded-lg" />
            <Skeleton className="h-4 w-2/3 max-w-lg rounded" />
            <div className="flex items-center gap-3">
              <Skeleton className="size-9 rounded-full" />
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-3.5 w-36 rounded" />
                <Skeleton className="h-3 w-24 rounded" />
              </div>
            </div>
            <div className="flex flex-wrap gap-4 pt-0.5">
              <Skeleton className="h-4 w-20 rounded" />
              <Skeleton className="h-4 w-20 rounded" />
              <Skeleton className="h-4 w-36 rounded" />
              <Skeleton className="h-4 w-16 rounded" />
            </div>
          </div>

          <div className="flex flex-[1_1_260px] items-center gap-5 rounded-2xl border border-[#E8EDFF] bg-[#F6F9FE] p-5">
            <Skeleton className="size-24 shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-32 rounded" />
              <Skeleton className="h-4 w-44 rounded" />
              <Skeleton className="h-11 w-40 rounded-xl" />
            </div>
          </div>
        </Card>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[74px] rounded-2xl" />
          ))}
        </div>

        {/* Main Tabs + Right Rail */}
        <div className="flex flex-wrap items-start gap-6">
          <div className="min-w-0 flex-[999_1_560px] space-y-4">
            {/* Tabs Bar */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-[14px] border border-slate-200 bg-white p-1.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-28 rounded-[10px]" />
              ))}
            </div>

            {/* Module Cards */}
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Skeleton className="size-9 rounded-xl" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-4 w-48 rounded" />
                        <Skeleton className="h-3 w-28 rounded" />
                      </div>
                    </div>
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Right Rail */}
          <aside className="flex max-w-[380px] flex-[1_1_300px] flex-col gap-4">
            <Skeleton className="h-36 w-full rounded-2xl" />
            <Skeleton className="h-40 w-full rounded-2xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
          </aside>
        </div>
      </SkeletonScreen>
    </LearnerShell>
  );
}
