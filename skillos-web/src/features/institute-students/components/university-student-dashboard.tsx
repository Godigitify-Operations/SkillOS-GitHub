"use client";

import Link from "next/link";
import { Award, BookOpen, CheckCircle2, Code2, Flame, Trophy } from "lucide-react";
import type { CompleteOnboardingPayload } from "@/features/onboarding/schemas/onboarding";
import { useUniversityCourses } from "@/features/courses/hooks/use-courses";
import {
  useLearnerContestAnalyticsQuery,
  useLearnerContestsQuery,
} from "@/features/contests/hooks/use-learner-contests";
import { useMySkillPassport } from "@/features/skill-passport/data/queries";
import { ContestQueryErrorBanner } from "@/features/contests/components/contest-query-error-banner";
import {
  CODE_STUDIO_PROBLEM_SOLVING_PATH,
  COURSES_PATH,
  STUDENT_CONTESTS_PATH,
  STUDENT_SKILL_PASSPORT_PATH,
  courseDetailsPath,
} from "@/lib/routes";

interface Props {
  profile?: CompleteOnboardingPayload | null;
  userName?: string | null;
}

function formatStudentName(name?: string | null): string {
  if (!name?.trim()) return "Student";
  const trimmed = name.trim();
  if (trimmed.includes("@")) {
    const localPart = trimmed.split("@")[0];
    const firstWord = localPart.split(/[._-]/)[0];
    if (firstWord) {
      return firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
    }
  }
  const first = trimmed.split(/\s+/)[0];
  return first ? first.charAt(0).toUpperCase() + first.slice(1) : trimmed;
}

export function UniversityStudentDashboard({ profile, userName }: Props) {
  const displayName = formatStudentName(userName);

  const universityCoursesQuery = useUniversityCourses(
    { universityId: profile?.universityId ?? undefined, page: 1, pageSize: 6 },
    Boolean(profile?.universityId),
  );
  const contestsQuery = useLearnerContestsQuery({ pageSize: 4 });
  const analyticsQuery = useLearnerContestAnalyticsQuery({ range: "6m" });
  const passportQuery = useMySkillPassport();

  const courses = universityCoursesQuery.data?.items?.items ?? [];
  const programmeName = universityCoursesQuery.data?.programmeName;
  const contests = contestsQuery.data?.items ?? [];
  const analytics = analyticsQuery.data;
  const passport = passportQuery.data;

  const kpiCards = [
    {
      label: "Contests Attempted",
      value: analyticsQuery.isError && !analytics ? "—" : String(analytics?.attemptedCount ?? 0),
      icon: Trophy,
      tone: "bg-indigo-50 text-indigo-700",
    },
    {
      label: "Overall Accuracy",
      value:
        analyticsQuery.isError && !analytics
          ? "—"
          : `${analytics?.overallAccuracyPercent ?? 0}%`,
      icon: CheckCircle2,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Total XP",
      value:
        analyticsQuery.isError && !analytics
          ? "—"
          : (analytics?.totalXp ?? passport?.stats.totalPoints ?? 0).toLocaleString(),
      icon: Flame,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Certificates",
      value:
        passportQuery.isError && !passport
          ? "—"
          : String(passport?.certifications.length ?? 0),
      icon: Award,
      tone: "bg-purple-50 text-purple-700",
    },
  ];

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Welcome & Activity Summary */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand">
            {profile?.universityName || universityCoursesQuery.data?.universityName || "University Student"}
          </span>
          {(programmeName || profile?.cohortId) && (
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              {programmeName || "Academic Cohort"}
            </span>
          )}
        </div>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">
          Welcome back, {displayName}!
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Track your university curriculum, live cohort contests, and verified skill credentials.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
              >
                <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${card.tone}`}>
                  <Icon className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-lg font-bold leading-tight text-slate-900">
                    {card.value}
                  </p>
                  <p className="truncate text-xs text-slate-500">{card.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {analyticsQuery.isError && !analytics && (
        <ContestQueryErrorBanner
          title="Unable to load contest activity"
          description="Your contest metrics and XP summary could not be fetched."
          onRetry={() => void analyticsQuery.refetch()}
          isRetrying={analyticsQuery.isFetching}
        />
      )}

      {/* Main Grid: Curriculum & Contests */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Enrolled University Curriculum */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <BookOpen className="size-5 text-brand" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">
                University Curriculum
              </h2>
            </div>
            <Link
              href={COURSES_PATH}
              className="text-xs font-semibold text-brand hover:underline"
            >
              Browse Courses →
            </Link>
          </div>

          {universityCoursesQuery.isError && courses.length === 0 ? (
            <div className="mt-4">
              <ContestQueryErrorBanner
                title="Unable to load university curriculum"
                description="Your cohort courses could not be fetched right now."
                onRetry={() => void universityCoursesQuery.refetch()}
                isRetrying={universityCoursesQuery.isFetching}
              />
            </div>
          ) : universityCoursesQuery.isLoading ? (
            <p className="mt-4 text-sm text-slate-500">Loading your curriculum...</p>
          ) : courses.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
              <p className="text-sm font-medium text-slate-700">
                No university courses assigned yet.
              </p>
              <Link
                href={COURSES_PATH}
                className="mt-2 inline-block text-xs font-semibold text-brand hover:underline"
              >
                Explore all courses →
              </Link>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {courses.map((course) => (
                <Link
                  key={course.id}
                  href={courseDetailsPath(course.slug)}
                  className="flex items-center justify-between gap-4 py-3 transition-colors hover:bg-slate-50/70 rounded-lg px-2 -mx-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {course.courseCode && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          {course.courseCode}
                        </span>
                      )}
                      <span className="text-[11px] font-medium text-slate-500">
                        Semester {course.semester}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                      {course.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {course.totalLessons} lessons · {course.totalHours}h
                      {course.credits ? ` · ${course.credits} credits` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-brand">
                    Open →
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Contests & Practice Column */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Trophy className="size-5 text-amber-600" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-900">
                  Cohort &amp; Public Contests
                </h2>
              </div>
              <Link
                href={STUDENT_CONTESTS_PATH}
                className="text-xs font-semibold text-brand hover:underline"
              >
                View All →
              </Link>
            </div>

            {contestsQuery.isError && contests.length === 0 ? (
              <div className="mt-4">
                <ContestQueryErrorBanner
                  title="Unable to load contests"
                  description="Upcoming and active contests could not be fetched."
                  onRetry={() => void contestsQuery.refetch()}
                  isRetrying={contestsQuery.isFetching}
                />
              </div>
            ) : contestsQuery.isLoading ? (
              <p className="mt-4 text-sm text-slate-500">Loading contests...</p>
            ) : contests.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No active or upcoming contests right now.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {contests.map((contest) => (
                  <Link
                    key={contest.id}
                    href={STUDENT_CONTESTS_PATH}
                    className="block rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 transition-colors hover:bg-slate-100/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-slate-900">
                        {contest.title}
                      </span>
                      <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-indigo-700">
                        {contest.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {contest.problemsCount} problems · {contest.durationMinutes} mins
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Code2 className="size-5 text-emerald-600" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-900">
                  Skill Passport &amp; Practice
                </h2>
              </div>
              <Link
                href={STUDENT_SKILL_PASSPORT_PATH}
                className="text-xs font-semibold text-brand hover:underline"
              >
                Passport →
              </Link>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {passport
                ? `${passport.skillGraph.length} tracked skill domains · ${passport.stats.contestsCount} contests recorded`
                : "Practice problems in Code Studio to build verified skill proficiency."}
            </p>
            <div className="mt-4">
              <Link
                href={CODE_STUDIO_PROBLEM_SOLVING_PATH}
                className="inline-flex items-center justify-center rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand/90"
              >
                Open Code Studio →
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
