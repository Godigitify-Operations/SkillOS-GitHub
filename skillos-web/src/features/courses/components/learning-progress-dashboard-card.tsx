"use client";

import Link from "next/link";
import { FluidArrowRight } from "@/utils/fluid_arrow";
import { DASHBOARD_PATH } from "@/lib/routes";
import { useLearningProgressSummary } from "../hooks/use-courses";

function HeroBookOpenIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.75}
      stroke="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25"
      />
    </svg>
  );
}

function HeroAcademicCapIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.75}
      stroke="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a50.636 50.636 0 0 0-2.658-.813A59.906 59.906 0 0 1 12 3.493a59.903 59.903 0 0 1 10.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0 1 12 13.489a50.702 50.702 0 0 1 7.74-3.342M6.75 15a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm0 0v-3.675A55.378 55.378 0 0 1 12 8.443m-7.007 11.55A5.981 5.981 0 0 0 6.75 15.75v-1.5"
      />
    </svg>
  );
}

function HeroClockIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.75}
      stroke="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
      />
    </svg>
  );
}

function HeroCheckBadgeSolidIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M8.603 3.799A4.49 4.49 0 0 1 12 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 0 1 3.498 1.307 4.491 4.491 0 0 1 1.307 3.497A4.49 4.49 0 0 1 21.75 12a4.49 4.49 0 0 1-1.549 3.397 4.491 4.491 0 0 1-1.307 3.497 4.491 4.491 0 0 1-3.497 1.307A4.49 4.49 0 0 1 12 21.75a4.49 4.49 0 0 1-3.397-1.549 4.49 4.49 0 0 1-3.498-1.306 4.491 4.491 0 0 1-1.307-3.498A4.49 4.49 0 0 1 2.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 0 1 1.307-3.497 4.49 4.49 0 0 1 3.497-1.307Zm7.007 6.387a.75.75 0 1 0-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 0 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.094l3.75-5.25Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function HeroTrophySolidIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M5.166 2.621v.858c-1.035.148-2.059.33-3.071.543a.75.75 0 0 0-.584.859 6.753 6.753 0 0 0 6.138 5.6 6.73 6.73 0 0 0 2.743 1.346A6.707 6.707 0 0 1 9.279 15H8.54c-1.036 0-1.875.84-1.875 1.875V19.5h-.75a2.25 2.25 0 0 0-2.25 2.25c0 .414.336.75.75.75h15a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-2.25-2.25h-.75v-2.625c0-1.036-.84-1.875-1.875-1.875h-.739a6.706 6.706 0 0 1-1.112-3.173 6.73 6.73 0 0 0 2.743-1.347 6.753 6.753 0 0 0 6.139-5.6.75.75 0 0 0-.585-.858 47.077 47.077 0 0 0-3.07-.543V2.62a.75.75 0 0 0-.658-.744 49.22 49.22 0 0 0-6.093-.377c-2.063 0-4.096.128-6.093.377a.75.75 0 0 0-.657.744Zm0 2.629c0 1.196.312 2.32.857 3.294A5.266 5.266 0 0 1 3.16 5.337a45.6 45.6 0 0 1 2.006-.343v.256Zm13.5 0v-.256c.674.1 1.343.214 2.006.343a5.265 5.265 0 0 1-2.863 3.207 6.72 6.72 0 0 0 .857-3.294Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

/**
 * LearningProgressDashboardCard:
 * Dark orange progress dashboard card with Heroicons and 3 metric cards:
 * 1. Semester Courses In Progress (3/6) + 50% Circular Ring
 * 2. Certificates Earned (2) + Heroicons Badges
 * 3. Learning Time This Semester (32 hrs) + Monthly Mini Bar Chart (Jan-Jun)
 */
export function LearningProgressDashboardCard() {
  const { data: summary, isLoading } = useLearningProgressSummary();

  const coursesInProgress = summary?.coursesInProgress ?? 0;
  const totalSemesterCourses = summary?.totalSemesterCourses ?? 0;
  const progressPercent = summary?.progressPercent ?? 0;
  const certificatesEarned = summary?.certificatesEarned ?? 0;
  const learningHours = summary?.learningHoursThisSemester ?? 0;
  const monthlyHours = summary?.monthlyHours ?? [];
  const maxMonthHours = Math.max(...monthlyHours.map((m) => m.hours), 0);

  return (
    <div className="relative w-full overflow-hidden rounded-[16px] border border-orange-700/30 bg-gradient-to-r from-orange-600 via-orange-600 to-orange-700 p-5 shadow-[0px_8px_24px_rgba(234,88,12,0.22)]">
      {/* Subtle ambient highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-16 size-56 rounded-full bg-amber-300/20 blur-2xl"
      />
      {/* Header Row */}
      <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col">
          <h3 className="font-sans text-sm font-bold text-white sm:text-base">
            Your Learning Progress
          </h3>
          <p className="font-sans text-xs text-white/90">
            Track your university courses and skill development.
          </p>
        </div>

        <Link
          href={DASHBOARD_PATH}
          className="group inline-flex items-center gap-2 self-start rounded-full border border-white/80 bg-white px-5 py-2 text-xs font-bold text-orange-700 shadow-xs transition-all hover:bg-orange-50 hover:shadow-sm active:scale-[0.98] sm:self-auto cursor-pointer"
        >
          <span>View Learning Dashboard</span>
          <FluidArrowRight size={14} strokeWidth={2.5} className="size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="relative z-10 mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Metric 1: Semester Courses */}
        <div className="flex items-center justify-between rounded-[12px] border border-slate-100 bg-white p-3.5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-blue-50 text-course-blue-btn">
              <HeroBookOpenIcon className="size-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-sans text-sm font-extrabold text-slate-900 tabular-nums">
                {isLoading ? "—" : `${coursesInProgress} / ${totalSemesterCourses}`}
              </span>
              <span className="font-sans text-[10px] font-medium leading-tight text-slate-500">
                Semester Courses<br />In Progress
              </span>
            </div>
          </div>

          {/* Donut representation */}
          <div className="relative flex size-[52px] shrink-0 items-center justify-center">
            <svg className="size-full -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-slate-100"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-course-blue-btn transition-all duration-300"
                strokeDasharray={`${Math.min(100, Math.max(0, progressPercent))}, 100`}
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <span className="absolute font-sans text-[10px] font-extrabold text-course-blue-btn tabular-nums">
              {isLoading ? "—" : `${progressPercent}%`}
            </span>
          </div>
        </div>

        {/* Metric 2: Certificates */}
        <div className="flex items-center justify-between rounded-[12px] border border-slate-100 bg-white p-3.5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-indigo-50 text-indigo-600">
              <HeroAcademicCapIcon className="size-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-sans text-sm font-extrabold text-slate-900 tabular-nums">
                {isLoading ? "—" : certificatesEarned}
              </span>
              <span className="font-sans text-[10px] font-medium text-slate-500">
                Certificates Earned
              </span>
            </div>
          </div>

          {/* Heroicons Achievement Badges */}
          <div className="flex items-center -space-x-1.5">
            <div className="flex size-7 items-center justify-center rounded-full bg-orange-500 text-white shadow-xs ring-2 ring-white">
              <HeroCheckBadgeSolidIcon className="size-4" />
            </div>
            <div className="flex size-7 items-center justify-center rounded-full bg-amber-500 text-white shadow-xs ring-2 ring-white">
              <HeroTrophySolidIcon className="size-4" />
            </div>
          </div>
        </div>

        {/* Metric 3: Learning Time & Bars */}
        <div className="flex items-center justify-between rounded-[12px] border border-slate-100 bg-white p-3.5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-purple-50 text-purple-600">
              <HeroClockIcon className="size-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-sans text-sm font-extrabold text-slate-900 tabular-nums">
                {isLoading ? "—" : `${learningHours} hrs`}
              </span>
              <span className="font-sans text-[10px] font-medium leading-tight text-slate-500">
                Lecture Progress<br />(Last 6 Months)
              </span>
            </div>
          </div>

          {/* Mini Bar Graph */}
          <div className="flex h-9 items-end gap-1.5 pt-1">
            {monthlyHours.map((m) => {
              const heightPx =
                maxMonthHours > 0 && m.hours > 0
                  ? Math.max(6, Math.round((m.hours / maxMonthHours) * 28))
                  : 4;
              const barColor = m.hours > 0 ? "bg-emerald-500" : "bg-slate-200";
              return (
                <div
                  key={m.label}
                  className="flex flex-col items-center gap-1"
                  title={`${m.label}: ${m.hours} hrs`}
                >
                  <div
                    className={`w-2 rounded-t-[3px] transition-all duration-300 ${barColor}`}
                    style={{ height: `${heightPx}px` }}
                  />
                  <span className="font-sans text-[7px] text-slate-400">{m.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
