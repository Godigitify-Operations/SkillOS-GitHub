"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, ChevronLeft, ChevronRight, Play, Trophy, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { COURSES_PATH, STUDENT_CONTESTS_PATH, courseDetailsPath } from "@/lib/routes";
import type { CourseSummaryDto } from "@/services/courses-api";
import type { LearnerContestCard } from "@/services/learner-contests-api";
import { FluidArrowRight } from "@/utils/fluid_arrow";

interface LastActivityAndContestsRowProps {
  enrolledCourses: CourseSummaryDto[];
  suggestedCourses?: CourseSummaryDto[];
  progressPercent?: number;
  contests: LearnerContestCard[];
  isCoursesLoading?: boolean;
  isContestsLoading?: boolean;
}

function formatStartsIn(startIso: string, phase: LearnerContestCard["phase"]): string {
  if (phase === "live") return "Live now";
  if (phase === "ended") return "Ended";
  const start = new Date(startIso);
  if (Number.isNaN(start.getTime())) return "Upcoming";
  const diffMs = start.getTime() - Date.now();
  if (diffMs <= 0) return "Starting soon";
  const days = Math.floor(diffMs / 86_400_000);
  if (days >= 1) return `Starts in ${days} ${days === 1 ? "day" : "days"}`;
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours >= 1) return `Starts in ${hours} ${hours === 1 ? "hr" : "hrs"}`;
  const mins = Math.max(1, Math.floor(diffMs / 60_000));
  return `Starts in ${mins}m`;
}

export function LastActivityAndContestsRow({
  enrolledCourses,
  suggestedCourses = [],
  progressPercent = 0,
  contests,
  isCoursesLoading,
  isContestsLoading,
}: LastActivityAndContestsRowProps) {
  const [contestTab, setContestTab] = useState<"upcoming" | "registered">("upcoming");
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const lastCourse = enrolledCourses[0];

  const upcomingContests = useMemo(
    () => contests.filter((c) => c.phase === "upcoming" || c.phase === "live"),
    [contests],
  );
  const registeredContests = useMemo(
    () => contests.filter((c) => c.isJoined),
    [contests],
  );

  const activeList = contestTab === "upcoming" ? upcomingContests : registeredContests;
  const safeSlideIdx = activeList.length > 0 ? slideIdx % activeList.length : 0;
  const activeContest = activeList[safeSlideIdx];

  useEffect(() => {
    if (paused || activeList.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIdx((i) => (i + 1) % activeList.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused, activeList.length]);

  const handleTabChange = (next: "upcoming" | "registered") => {
    setContestTab(next);
    setSlideIdx(0);
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
      {/* Left: Your last activity (7 cols) */}
      <div className="flex flex-col gap-3 lg:col-span-7">
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-[18px] font-bold tracking-tight text-[#0D1538]">
            Your last activity
          </h2>
          <Link
            href={COURSES_PATH}
            className="text-xs font-semibold text-[#364DD2] hover:underline"
          >
            View all courses
          </Link>
        </div>

        <div className="flex flex-1 flex-col justify-between rounded-2xl border border-indigo-100/90 bg-gradient-to-br from-[#EEF2FF]/70 via-white to-[#FFF4EB]/70 p-5 shadow-[0_6px_24px_-16px_rgba(15,23,42,0.12)] sm:p-6">
          {isCoursesLoading ? (
            <div className="space-y-4">
              <div className="h-5 w-32 animate-pulse rounded bg-slate-100" />
              <div className="h-6 w-2/3 animate-pulse rounded bg-slate-100" />
              <div className="h-20 w-full animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : lastCourse ? (
            <>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#5E6789]">
                  <span className="font-semibold text-[#0D1538]">
                    {lastCourse.category || "Course"}
                  </span>
                  {lastCourse.difficultyLevel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{lastCourse.difficultyLevel}</span>
                    </>
                  )}
                  {lastCourse.totalHours > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{lastCourse.totalHours}h total</span>
                    </>
                  )}
                </div>
                <h3 className="m-0 text-[20px] font-bold leading-snug tracking-tight text-[#0D1538]">
                  {lastCourse.title}
                </h3>
                {lastCourse.subtitle && (
                  <p className="m-0 line-clamp-1 text-[13.5px] text-[#5E6789]">
                    {lastCourse.subtitle}
                  </p>
                )}
              </div>

              <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-[26px] font-bold leading-none tracking-tight text-[#0D1538] tabular-nums">
                      {Math.min(100, Math.max(0, progressPercent))}%
                    </span>
                    <span className="text-xs font-medium text-[#5E6789]">
                      complete
                      {lastCourse.totalModules > 0
                        ? ` · ${lastCourse.totalModules} ${lastCourse.totalModules === 1 ? "module" : "modules"}`
                        : lastCourse.totalLessons > 0
                          ? ` · ${lastCourse.totalLessons} ${lastCourse.totalLessons === 1 ? "lesson" : "lessons"}`
                          : ""}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className="h-full rounded-full bg-[#364DD2] transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
                    />
                  </div>
                </div>

                <Link
                  href={courseDetailsPath(lastCourse.slug)}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#0D1538] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#19255a]"
                >
                  <Play className="size-3 fill-current" aria-hidden="true" />
                  <span>Continue learning</span>
                </Link>
              </div>
            </>
          ) : (
            <div className="grid flex-1 grid-cols-1 items-start gap-6 sm:grid-cols-12 sm:gap-8">
              <div className="flex h-full flex-col justify-between sm:col-span-5 sm:pr-2">
                <div>
                  <h3 className="m-0 text-[19px] font-bold leading-snug tracking-tight text-[#0D1538]">
                    No courses started yet
                  </h3>
                  <p className="mt-4 mb-0 max-w-[240px] text-[13px] leading-relaxed text-[#5E6789]">
                    Enroll in a course to track your progress and resume here.
                  </p>
                </div>
                <div className="pt-8">
                  <Link
                    href={COURSES_PATH}
                    className="group/cta inline-flex items-center justify-center gap-2 rounded-md bg-[#0D1538] px-5 py-2.5 text-[13px] font-semibold text-white shadow-xs transition-all hover:bg-[#19255a]"
                  >
                    <span>Browse courses</span>
                    <FluidArrowRight
                      size={15}
                      strokeWidth={2.2}
                      className="transition-transform group-hover/cta:translate-x-0.5"
                    />
                  </Link>
                </div>
              </div>

              <div className="sm:col-span-7 sm:border-l sm:border-indigo-100/80 sm:pl-6">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-wider text-[#5E6789] uppercase">
                    Good places to start
                  </span>
                </div>
                <div className="space-y-1">
                  {suggestedCourses.slice(0, 3).map((course) => (
                    <Link
                      key={course.id}
                      href={courseDetailsPath(course.slug)}
                      className="group flex items-center justify-between gap-3 rounded-lg px-2.5 py-2.5 transition-all hover:bg-[#EEF2FF]/70"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold text-[#0D1538] transition-colors group-hover:text-[#364DD2]">
                          {course.title}
                        </div>
                        <div className="mt-0.5 text-[11.5px] text-[#5E6789] tabular-nums">
                          {[
                            course.difficultyLevel,
                            course.totalHours > 0 ? `${course.totalHours}h` : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                      </div>
                      <ChevronRight
                        className="size-4 shrink-0 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-[#364DD2]"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                  {suggestedCourses.length === 0 && (
                    <div className="py-4 text-xs text-[#5E6789]">
                      Explore the catalog to find your next course.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Contests & events for you (5 cols) */}
      <div className="flex flex-col gap-3 lg:col-span-5">
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-[18px] font-bold tracking-tight text-[#0D1538]">
            Contests for you
          </h2>
          <Link
            href={STUDENT_CONTESTS_PATH}
            className="text-xs font-semibold text-[#364DD2] hover:underline"
          >
            See all
          </Link>
        </div>

        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="flex flex-1 flex-col justify-between rounded-2xl border border-[#E4E8F5] bg-white p-5 shadow-[0_6px_24px_-16px_rgba(15,23,42,0.12)]"
        >
          {/* Tabs */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 rounded-full bg-[#F4F6FD] p-1">
              <button
                type="button"
                onClick={() => handleTabChange("upcoming")}
                className={cn(
                  "cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold transition-all",
                  contestTab === "upcoming"
                    ? "bg-white text-[#364DD2] shadow-xs"
                    : "text-[#5E6789] hover:text-[#0D1538]",
                )}
              >
                Upcoming ({upcomingContests.length})
              </button>
              <button
                type="button"
                onClick={() => handleTabChange("registered")}
                className={cn(
                  "cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold transition-all",
                  contestTab === "registered"
                    ? "bg-white text-[#364DD2] shadow-xs"
                    : "text-[#5E6789] hover:text-[#0D1538]",
                )}
              >
                Registered ({registeredContests.length})
              </button>
            </div>

            {activeList.length > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous contest"
                  onClick={() =>
                    setSlideIdx((i) => (i - 1 + activeList.length) % activeList.length)
                  }
                  className="flex size-7 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:border-[#364DD2]/40 hover:text-[#364DD2]"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next contest"
                  onClick={() => setSlideIdx((i) => (i + 1) % activeList.length)}
                  className="flex size-7 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:border-[#364DD2]/40 hover:text-[#364DD2]"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            )}
          </div>

          {/* Active contest card */}
          {isContestsLoading ? (
            <div className="mt-4 space-y-3">
              <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
              <div className="h-6 w-4/5 animate-pulse rounded bg-slate-100" />
              <div className="h-9 w-full animate-pulse rounded-lg bg-slate-100" />
            </div>
          ) : activeContest ? (
            <div className="mt-4 flex flex-1 flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                      activeContest.phase === "live"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-indigo-50 text-[#364DD2]",
                    )}
                  >
                    {activeContest.category || "Coding contest"}
                  </span>
                  {activeContest.difficulty && (
                    <span className="text-[11px] font-medium text-slate-500">
                      {activeContest.difficulty}
                    </span>
                  )}
                </div>

                <h3 className="m-0 line-clamp-2 text-[16px] font-bold leading-snug text-[#0D1538]">
                  {activeContest.title}
                </h3>

                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-[#5E6789]">
                  <span className="inline-flex items-center gap-1">
                    <Users className="size-3.5 text-slate-400" aria-hidden="true" />
                    {activeContest.participantsCount} joined
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Trophy className="size-3.5 text-slate-400" aria-hidden="true" />
                    {activeContest.problemsCount}{" "}
                    {activeContest.problemsCount === 1 ? "problem" : "problems"}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <Calendar className="size-3.5 text-orange-500" aria-hidden="true" />
                  {formatStartsIn(activeContest.startIso, activeContest.phase)}
                </span>

                <Link
                  href={`${STUDENT_CONTESTS_PATH}/${encodeURIComponent(activeContest.slug)}`}
                  className="inline-flex items-center justify-center rounded-[4px] bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
                >
                  {activeContest.isJoined ? "View contest" : "Register"}
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center">
              <p className="m-0 text-sm font-semibold text-slate-800">
                {contestTab === "registered"
                  ? "No registered contests yet"
                  : "No upcoming contests right now"}
              </p>
              <p className="mt-1 mb-0 text-xs text-slate-500">
                {contestTab === "registered"
                  ? "Switch to Upcoming to join an active contest."
                  : "Check back soon for new challenges."}
              </p>
            </div>
          )}

          {/* Dots */}
          {activeList.length > 1 && (
            <div className="mt-3 flex items-center justify-center gap-1.5">
              {activeList.slice(0, 6).map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`Show contest ${idx + 1}`}
                  onClick={() => setSlideIdx(idx)}
                  className={cn(
                    "h-1.5 cursor-pointer rounded-full transition-all",
                    idx === safeSlideIdx ? "w-5 bg-[#364DD2]" : "w-1.5 bg-slate-200 hover:bg-slate-300",
                  )}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
