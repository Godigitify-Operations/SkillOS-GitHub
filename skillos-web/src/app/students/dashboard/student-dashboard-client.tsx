"use client";

import { StudentPageLayout } from "@/components/layout/student-page-layout";

/**
 * Dedicated Student Dashboard Shell:
 * Uses the shared StudentPageLayout (identical navbar, searchbar, notification, and sidebar).
 */
export function StudentDashboardClient() {
  return (
    <StudentPageLayout>
      <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500 shadow-xs">
        No Dashboard!
      </div>
    </StudentPageLayout>
  );
}
