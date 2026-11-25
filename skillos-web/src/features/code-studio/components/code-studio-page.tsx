"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { CodeStudioHeroBanner } from "./code-studio-hero-banner";
import { MyAssignmentsCard } from "./my-assignments-card";
import { MyPerformanceCard } from "./my-performance-card";
import { CurrentCoursesCard } from "./current-courses-card";
import { RecentActivityCard } from "./recent-activity-card";
import { PracticeImproveBanner } from "./practice-improve-banner";
import { useCodeStudioDashboard } from "../data/queries";

export function CodeStudioSkeleton() {
  return (
    <div className="flex w-full flex-col gap-6" aria-hidden="true">
      <Skeleton className="h-[140px] w-full rounded-[20px] sm:h-[170px] lg:h-[190px]" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <Skeleton className="h-[340px] w-full rounded-2xl" />
          <Skeleton className="h-[240px] w-full rounded-2xl" />
        </div>
        <div className="flex flex-col gap-6 lg:col-span-4">
          <Skeleton className="h-[280px] w-full rounded-2xl" />
          <Skeleton className="h-[300px] w-full rounded-2xl" />
        </div>
      </div>
      <Skeleton className="h-[150px] w-full rounded-2xl" />
    </div>
  );
}

/**
 * Code Studio Page matching Figma Frame #452:1252 ("code flow university student"):
 * - Top Hero Banner
 * - 2-Column Grid (Span 8 / Span 4 matching Figma #452:1424 & #452:1613):
 *   - Left: My Assignments (4) + My Performance (Donut + Trend Chart) -> Span 8
 *   - Right: Current Courses (4) + Recent Activity (4) -> Span 4
 *     * Parallel bottom alignment: Recent Activity card aligns flush with My Performance bottom
 * - Bottom Banner: Practice & Improve (Clean background image + coded typography and CTA)
 */
export function CodeStudioPage() {
  const { data, isLoading } = useCodeStudioDashboard();

  if (isLoading || !data) {
    return <CodeStudioSkeleton />;
  }

  return (
    <div className="flex w-full flex-col gap-6">
      {/* 1. Hero Banner */}
      <section aria-label="Code Studio Hero Banner">
        <CodeStudioHeroBanner />
      </section>

      {/* 2. Main 2-Column Content Area */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Left Column (Span 8: My Assignments + My Performance) */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          <section aria-label="My Assignments">
            <MyAssignmentsCard assignments={data.assignments} />
          </section>

          <section aria-label="My Performance">
            <MyPerformanceCard stats={data.performance} />
          </section>
        </div>

        {/* Right Column (Span 4: Current Courses + Recent Activity) */}
        <div className="flex flex-col gap-6 lg:col-span-4 h-full">
          <section aria-label="Current Courses">
            <CurrentCoursesCard courses={data.courses} />
          </section>

          <section aria-label="Recent Activity" className="flex flex-1 flex-col">
            <RecentActivityCard activities={data.recentActivity} className="flex-1" />
          </section>
        </div>
      </div>

      {/* 3. Bottom Banner: Practice & Improve */}
      <section aria-label="Practice and Improve">
        <PracticeImproveBanner />
      </section>
    </div>
  );
}
