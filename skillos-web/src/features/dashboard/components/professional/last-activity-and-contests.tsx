"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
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

const PARTICIPANT_AVATARS = [
  "/auth/avatar-1.webp",
  "/auth/avatar-2.webp",
  "/auth/avatar-3.webp",
] as const;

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

interface LastActivityCardProps {
  enrolledCourses: CourseSummaryDto[];
  suggestedCourses?: CourseSummaryDto[];
  progressPercent?: number;
  isCoursesLoading?: boolean;
}

interface ContestsForYouCardProps {
  contests: LearnerContestCard[];
  isContestsLoading?: boolean;
}

export function LastActivityCard({
  enrolledCourses,
  suggestedCourses = [],
  progressPercent = 0,
  isCoursesLoading,
}: LastActivityCardProps) {
  const lastCourse = enrolledCourses[0];

  return (
    <div className="flex h-full flex-col gap-3">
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
  );
}

export function ContestsForYouCard({
  contests,
  isContestsLoading,
}: ContestsForYouCardProps) {
  const [contestTab, setContestTab] = useState<"upcoming" | "registered">("upcoming");
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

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
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="flex h-full flex-col justify-between rounded-2xl bg-[#5B21B6] p-4 text-white shadow-[0_10px_28px_-14px_rgba(91,33,182,0.5)] sm:p-5"
    >
      {/* Heading + View all inside card */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="m-0 text-[16px] font-bold tracking-tight text-white">
          Contests for you
        </h2>
        <Link
          href={STUDENT_CONTESTS_PATH}
          className="text-xs font-semibold text-white/90 hover:text-white hover:underline"
        >
          View all
        </Link>
      </div>

      {/* Tabs + Arrows */}
      <div className="flex items-center justify-between gap-1.5">
          <div className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#3E137C] p-0.5">
            <button
              type="button"
              onClick={() => handleTabChange("upcoming")}
              className={cn(
                "cursor-pointer whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-all",
                contestTab === "upcoming"
                  ? "bg-white text-[#3E137C] shadow-xs"
                  : "text-white/90 hover:text-white",
              )}
            >
              Upcoming ({upcomingContests.length})
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("registered")}
              className={cn(
                "cursor-pointer whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-all",
                contestTab === "registered"
                  ? "bg-white text-[#3E137C] shadow-xs"
                  : "text-white/90 hover:text-white",
              )}
            >
              Registered ({registeredContests.length})
            </button>
          </div>

          {activeList.length > 1 && (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label="Previous contest"
                onClick={() =>
                  setSlideIdx((i) => (i - 1 + activeList.length) % activeList.length)
                }
                className="flex size-7 cursor-pointer items-center justify-center rounded-full bg-[#3E137C] text-white transition-colors hover:bg-[#320e68]"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <button
                type="button"
                aria-label="Next contest"
                onClick={() => setSlideIdx((i) => (i + 1) % activeList.length)}
                className="flex size-7 cursor-pointer items-center justify-center rounded-full bg-[#3E137C] text-white transition-colors hover:bg-[#320e68]"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Active contest content */}
        {isContestsLoading ? (
          <div className="mt-3 space-y-2">
            <div className="h-3.5 w-20 animate-pulse rounded bg-white/15" />
            <div className="h-5 w-4/5 animate-pulse rounded bg-white/15" />
            <div className="h-8 w-full animate-pulse rounded-lg bg-white/15" />
          </div>
        ) : activeContest ? (
          <div className="mt-4 flex flex-1 flex-col justify-between gap-4">
            <div className="flex flex-col justify-start gap-3 py-1">
              <div className="space-y-1.5">
                <p className="m-0 text-xs font-medium text-white/70">
                  {[
                    activeContest.category || "Coding contest",
                    activeContest.difficulty,
                    `${activeContest.problemsCount} ${activeContest.problemsCount === 1 ? "problem" : "problems"}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>

                <h3 className="m-0 line-clamp-3 text-[20px] font-bold leading-[1.28] tracking-tight text-white">
                  {activeContest.title}
                </h3>

                {activeContest.subtitle && (
                  <p className="m-0 line-clamp-2 text-xs leading-relaxed text-white/75">
                    {activeContest.subtitle}
                  </p>
                )}
              </div>

              {/* Stacked participant avatars + joined count */}
              <div className="flex items-center gap-2.5 pt-1">
                <div className="flex -space-x-2">
                  {PARTICIPANT_AVATARS.map((src, i) => (
                    <img
                      key={src}
                      src={src}
                      alt=""
                      className="size-7 rounded-full border-2 border-[#5B21B6] object-cover"
                      style={{ zIndex: PARTICIPANT_AVATARS.length - i }}
                    />
                  ))}
                </div>
                <span className="text-xs font-medium text-white/80 tabular-nums">
                  {activeContest.participantsCount > 1
                    ? `+${activeContest.participantsCount} others joined`
                    : activeContest.participantsCount === 1
                      ? "1 joined"
                      : "Be the first to join"}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-white/15 pt-3">
              <span className="text-[11.5px] font-medium text-white/90">
                {formatStartsIn(activeContest.startIso, activeContest.phase)}
              </span>

              <Link
                href={`${STUDENT_CONTESTS_PATH}/${encodeURIComponent(activeContest.slug)}`}
                className="inline-flex h-8 items-center justify-center rounded-[4px] bg-white px-3.5 text-[11.5px] font-semibold text-[#3E137C] shadow-xs transition-opacity hover:opacity-90"
              >
                {activeContest.isJoined ? "View contest" : "Register"}
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex flex-1 flex-col items-center justify-center px-3 py-4 text-center">
            {/* Minimal desert cactus illustration */}
            <svg
              width="124"
              height="68"
              viewBox="0 0 124 68"
              fill="none"
              aria-hidden="true"
              className="mb-3 opacity-90"
            >
              {/* Soft sand dune */}
              <path
                d="M12 58C26 48 44 45 62 45C80 45 98 48 112 58C98 62 80 63 62 63C44 63 26 62 12 58Z"
                fill="white"
                fillOpacity="0.14"
              />
              {/* Tiny sparkles */}
              <path
                d="M42 15L43 18L46 19L43 20L42 23L41 20L38 19L41 18L42 15Z"
                fill="white"
                fillOpacity="0.32"
              />
              <circle cx="80" cy="14" r="1.4" fill="white" fillOpacity="0.35" />
              <circle cx="29" cy="30" r="1.1" fill="white" fillOpacity="0.28" />
              <path
                d="M92 26L92.7 28L94.7 28.7L92.7 29.4L92 31.4L91.3 29.4L89.3 28.7L91.3 28L92 26Z"
                fill="white"
                fillOpacity="0.28"
              />
              {/* Left small cactus */}
              <path
                d="M36 53V37M36 45H32.5C31.4 45 30.5 44.1 30.5 43V40M36 42H39C40.1 42 41 41.1 41 40V38"
                stroke="white"
                strokeOpacity="0.32"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Right small cactus */}
              <path
                d="M88 53V40M88 47H85C84 47 83.2 46.2 83.2 45.2V43M88 45H90.8C91.8 45 92.6 44.2 92.6 43.2V41"
                stroke="white"
                strokeOpacity="0.28"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Center main cactus */}
              <path
                d="M62 52V20M62 39H55C53.3 39 52 37.7 52 36V29M62 34H69C70.7 34 72 32.7 72 31V25"
                stroke="white"
                strokeOpacity="0.45"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <p className="m-0 text-[13px] font-bold text-white">
              {contestTab === "registered"
                ? "No registered contests yet!"
                : "No upcoming contests right now!"}
            </p>
            <p className="mt-1 mb-0 max-w-[230px] text-[11.5px] leading-relaxed text-white/75">
              {contestTab === "registered"
                ? "Switch to Upcoming to join an active contest."
                : "Check back soon for new challenges and coding events."}
            </p>
          </div>
        )}

        {/* Dots */}
        {activeList.length > 1 && (
          <div className="mt-2.5 flex items-center justify-center gap-1.5">
            {activeList.slice(0, 6).map((c, idx) => (
              <button
                key={c.id}
                type="button"
                aria-label={`Show contest ${idx + 1}`}
                onClick={() => setSlideIdx(idx)}
                className={cn(
                  "h-1.5 cursor-pointer rounded-full transition-all",
                  idx === safeSlideIdx ? "w-5 bg-white" : "w-1.5 bg-white/35 hover:bg-white/55",
                )}
              />
            ))}
          </div>
        )}
    </div>
  );
}

export function LastActivityAndContestsRow({
  enrolledCourses,
  suggestedCourses = [],
  progressPercent = 0,
  contests,
  isCoursesLoading,
  isContestsLoading,
}: LastActivityAndContestsRowProps) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
      <div className="lg:col-span-8">
        <LastActivityCard
          enrolledCourses={enrolledCourses}
          suggestedCourses={suggestedCourses}
          progressPercent={progressPercent}
          isCoursesLoading={isCoursesLoading}
        />
      </div>
      <div className="lg:col-span-4">
        <ContestsForYouCard
          contests={contests}
          isContestsLoading={isContestsLoading}
        />
      </div>
    </div>
  );
}
