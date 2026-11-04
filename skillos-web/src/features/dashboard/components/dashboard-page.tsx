"use client";

/**
 * DashboardPage:
 * Displays plain text "No Dashboard!" as requested.
 * The Student Courses experience is housed under /students/courses.
 */
export function DashboardPage() {
  return (
    <div className="flex min-h-[400px] w-full items-center justify-center p-8">
      <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
        No Dashboard!
      </h1>
    </div>
  );
}
