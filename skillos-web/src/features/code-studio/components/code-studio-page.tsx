"use client";

import { CodeStudioHeroBanner } from "./code-studio-hero-banner";
import { MyAssignmentsCard } from "./my-assignments-card";
import { MyPerformanceCard } from "./my-performance-card";
import { CurrentCoursesCard } from "./current-courses-card";
import { RecentActivityCard } from "./recent-activity-card";
import { PracticeImproveBanner } from "./practice-improve-banner";
import {
  MOCK_ASSIGNMENTS,
  MOCK_COURSES,
  MOCK_RECENT_ACTIVITY,
  MOCK_PERFORMANCE,
} from "../data/mock-code-studio";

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
            <MyAssignmentsCard assignments={MOCK_ASSIGNMENTS} />
          </section>

          <section aria-label="My Performance">
            <MyPerformanceCard stats={MOCK_PERFORMANCE} />
          </section>
        </div>

        {/* Right Column (Span 4: Current Courses + Recent Activity) */}
        <div className="flex flex-col gap-6 lg:col-span-4 h-full">
          <section aria-label="Current Courses">
            <CurrentCoursesCard courses={MOCK_COURSES} />
          </section>

          <section aria-label="Recent Activity" className="flex flex-1 flex-col">
            <RecentActivityCard activities={MOCK_RECENT_ACTIVITY} className="flex-1" />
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
