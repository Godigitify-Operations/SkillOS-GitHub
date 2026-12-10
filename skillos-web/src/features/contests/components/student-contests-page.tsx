"use client";

import { useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, RotateCcw, Trophy } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { StudentContestCardItem } from "../data/types";
import type { LearnerContestStatus } from "@/services/learner-contests-api";
import { useOnboardingProfile } from "@/features/onboarding/data/queries";
import {
  useJoinContestMutation,
  useLearnerContestAnalyticsQuery,
  useLearnerContestsQuery,
  useLearnerLeaderboardQuery,
} from "../hooks/use-learner-contests";
import {
  mapContestsToMyContestRows,
  mapLearnerContestsToCards,
} from "../utils/map-learner-contests";
import { FluidArrowRight } from "@/components/ui/fluid-arrow";
import { ContestAnalyticsSection } from "./contest-analytics-section";
import { ContestQueryErrorBanner } from "./contest-query-error-banner";
import { MyContestsView } from "./my-contests-view";
import { ReportsAnalyticsView } from "./reports-analytics-view";
import { StudentContestsSkeleton } from "./student-contests-skeleton";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { cn } from "@/lib/utils";

type PrimaryTab = "explore" | "my-contests" | "reports";
type StatusFilter = "all" | LearnerContestStatus;
type DifficultyFilter = string;

const ILLUSTRATION_SRC: Record<
  NonNullable<StudentContestCardItem["illustration"]>,
  string
> = {
  code: "/contests/card-codesprint-3d.svg",
  design: "/contests/card-design-3d.svg",
  eye: "/contests/card-eye-3d.svg",
  wireframe: "/contests/card-wireframe-3d.svg",
};

function formatContestDate(iso?: string | null): string {
  if (!iso) return "TBA";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "TBA";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ContestStatusBadge({ contest }: { contest: StudentContestCardItem }) {
  if (contest.status === "ongoing") {
    return (
      <span className="inline-flex h-[23px] items-center gap-1.5 rounded-full bg-[#07C04E] px-2.5 text-[11px] font-semibold leading-[14px] tracking-[0.0091em] text-white">
        <span className="size-2 rounded-full bg-white" aria-hidden="true" />
        Live
      </span>
    );
  }

  if (contest.status === "completed") {
    return (
      <span className="inline-flex h-[23px] items-center gap-1 rounded-full bg-[#CA3535] px-2.5 text-[11px] font-semibold leading-[14px] tracking-[0.0091em] text-white">
        <span>Completed</span>
        {contest.placement && (
          <>
            <span className="opacity-85">|</span>
            <img
              src="/contests/icon-trophy-white.svg"
              alt=""
              className="size-3 object-contain"
            />
            <span>{contest.placement}</span>
          </>
        )}
      </span>
    );
  }

  return (
    <span className="inline-flex h-[23px] items-center justify-center rounded-full bg-[#FFF6E0] px-2.5 text-[11px] font-semibold leading-[14px] tracking-[0.0091em] text-[#E6A203]">
      Upcoming
    </span>
  );
}

function TabIcon({ src, active }: { src: string; active: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 transition-colors"
      style={{
        width: 18,
        height: 18,
        backgroundColor: active ? "#3546CA" : "#475569",
        WebkitMaskImage: `url(${src})`,
        maskImage: `url(${src})`,
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
        WebkitMaskSize: "contain",
        maskSize: "contain",
      }}
    />
  );
}

export function StudentContestsPage() {
  const { data: onboardingProfile } = useOnboardingProfile();
  const [page, setPage] = useState(1);
  const [myPage, setMyPage] = useState(1);
  const [activeTab, setActiveTab] = useState<PrimaryTab>("explore");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const effectiveSearch = debouncedSearch.length >= 2 ? debouncedSearch : "";
  const [selectedSkill, setSelectedSkill] = useState("all");
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<DifficultyFilter>("all");
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>("all");
  const contestsQuery = useLearnerContestsQuery({
    search: effectiveSearch,
    status: selectedStatus,
    skill: selectedSkill,
    difficulty: selectedDifficulty,
    page,
    pageSize: 50,
  });
  const myContestsQuery = useLearnerContestsQuery({ mineOnly: true, page: myPage, pageSize: 50 });
  const leaderboardQuery = useLearnerLeaderboardQuery({ mineOnly: true });
  const analyticsQuery = useLearnerContestAnalyticsQuery({ range: "6m" });
  const joinMutation = useJoinContestMutation();

  const [selectedContest, setSelectedContest] =
    useState<StudentContestCardItem | null>(null);
  const analyticsRef = useRef<HTMLDivElement | null>(null);

  const leaderboardRows = useMemo(
    () => leaderboardQuery.data?.rows ?? [],
    [leaderboardQuery.data],
  );

  const contests = useMemo(() => {
    return mapLearnerContestsToCards(
      contestsQuery.data?.items ?? [],
      leaderboardRows,
    );
  }, [contestsQuery.data, leaderboardRows]);

  const myContests = useMemo(
    () => mapLearnerContestsToCards(myContestsQuery.data?.items ?? [], leaderboardRows),
    [myContestsQuery.data, leaderboardRows],
  );

  const myContestRows = useMemo(
    () => mapContestsToMyContestRows(myContests, leaderboardRows),
    [myContests, leaderboardRows],
  );

  const kpiStats = useMemo(() => {
    if (analyticsQuery.data) {
      return {
        attempted: analyticsQuery.data.attemptedCount,
        wins: analyticsQuery.data.winsCount,
        top3: analyticsQuery.data.top3Count,
      };
    }
    if (analyticsQuery.isError) {
      return { attempted: "—", wins: "—", top3: "—" };
    }
    return { attempted: 0, wins: 0, top3: 0 };
  }, [analyticsQuery.data, analyticsQuery.isError]);

  const skillOptions = useMemo(() => {
    if (contestsQuery.data?.summary.skillOptions.length) {
      return contestsQuery.data.summary.skillOptions;
    }
    return Array.from(
      new Set(contests.flatMap((c) => c.tags).filter((t) => t.trim().length > 0)),
    ).sort((a, b) => a.localeCompare(b));
  }, [contestsQuery.data, contests]);

  const difficultyOptions = contestsQuery.data?.summary.difficultyOptions ?? [];

  const filteredContests = contests;

  const handleEnroll = (contest: StudentContestCardItem) => {
    joinMutation.mutate(
      { slug: contest.slug, contestId: contest.id, title: contest.title },
      {
        onSuccess: () => {
          setSelectedContest((prev) =>
            prev && prev.id === contest.id
              ? {
                  ...prev,
                  isJoined: true,
                  participantsCount: prev.isJoined
                    ? prev.participantsCount
                    : prev.participantsCount + 1,
                }
              : prev,
          );
        },
      },
    );
  };

  const handleOpenReports = () => {
    setActiveTab("reports");
    requestAnimationFrame(() => {
      analyticsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const myContestsCount = myContestsQuery.data?.totalCount ?? myContestRows.length;

  const navTabs: Array<{ id: PrimaryTab; label: string; icon: string }> = [
    {
      id: "explore",
      label: "Explore Contests",
      icon: "/contests/tab-explore.svg",
    },
    {
      id: "my-contests",
      label: `My Contests (${myContestsCount})`,
      icon: "/contests/tab-my-contests.svg",
    },
    {
      id: "reports",
      label: "Reports & Analytics",
      icon: "/contests/tab-reports.svg",
    },
  ];

  if (contestsQuery.isLoading) {
    return <StudentContestsSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-[30px] font-bold leading-[36px] tracking-[-0.01em] text-[#111827]">
          Contests
        </h1>
        <p className="mt-1.5 text-[15px] leading-[19px] text-[#4B5563]">
          {activeTab === "explore"
            ? "Engage students through skill-based challenges, hackathons and learning contests."
            : onboardingProfile?.universityName
              ? `Analyze contest performance trends, skill progression, and detailed historical reports across ${onboardingProfile.universityName}.`
              : "Analyze contest performance trends, skill progression, and detailed historical reports across your contests."}
        </p>
      </div>

      {/* Hero Performance Banner */}
      <section
        aria-label="Your Contest Performance"
        className="relative overflow-hidden rounded-[20px] shadow-[0px_2px_4px_-2px_rgba(0,0,0,0.1),0px_4px_6px_-1px_rgba(0,0,0,0.1)]"
      >
        <img
          src="/contests/performance-banner-bg-78a194.png"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-black/50" aria-hidden="true" />

        <div className="relative z-10 flex min-h-[278px] flex-col justify-between gap-6 px-6 py-7 sm:px-9">
          <div>
            <h2 className="text-[25px] font-bold leading-[28px] tracking-[-0.012em] text-white">
              Your Contest Performance
            </h2>
            <p className="mt-2 text-[13px] leading-[18px] text-white/80">
              A quick summary of your contest activity and results.
            </p>
          </div>

          {/* 3 KPI Glassmorphic Cards */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex w-[181px] items-center gap-3 rounded-[12px] border border-[#9E7CFF] px-4 py-3"
              style={{
                background:
                  "linear-gradient(180deg, rgba(53, 70, 202, 1) 0%, rgba(0, 0, 0, 1) 100%)",
              }}
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-[#7B30FE]">
                <img
                  src="/contests/kpi-attempted.svg"
                  alt=""
                  className="size-5 object-contain"
                />
              </div>
              <div>
                <p className="text-[22px] font-bold leading-[27.5px] tracking-[-0.0136em] text-white">
                  {kpiStats.attempted}
                </p>
                <p className="text-[12px] font-medium leading-[16px] text-white">
                  Attempted
                </p>
              </div>
            </div>

            <div
              className="flex w-[181px] items-center gap-3 rounded-[12px] border border-[#9E7CFF] px-4 py-3"
              style={{
                background:
                  "linear-gradient(180deg, rgba(53, 70, 202, 1) 0%, rgba(0, 0, 0, 1) 100%)",
              }}
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-[#7B30FE]">
                <img
                  src="/contests/kpi-wins.svg"
                  alt=""
                  className="size-5 object-contain"
                />
              </div>
              <div>
                <p className="text-[22px] font-bold leading-[27.5px] tracking-[-0.0136em] text-white">
                  {kpiStats.wins}
                </p>
                <p className="text-[12px] font-medium leading-[16px] text-white">
                  Wins
                </p>
              </div>
            </div>

            <div
              className="flex w-[181px] items-center gap-3 rounded-[12px] border border-[#9E7CFF] px-4 py-3"
              style={{
                background:
                  "linear-gradient(180deg, rgba(53, 70, 202, 1) 0%, rgba(0, 0, 0, 1) 100%)",
              }}
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-[#7B30FE]">
                <img
                  src="/contests/kpi-top3.svg"
                  alt=""
                  className="size-5 object-contain"
                />
              </div>
              <div>
                <p className="text-[22px] font-bold leading-[27.5px] tracking-[-0.0136em] text-white">
                  {kpiStats.top3}
                </p>
                <p className="whitespace-nowrap text-[12px] font-medium leading-[16px] text-white">
                  Top 3 Positions
                </p>
              </div>
            </div>
          </div>

          {/* Banner CTA */}
          <div>
            <button
              type="button"
              onClick={handleOpenReports}
              className="group inline-flex h-[40px] w-[253px] items-center justify-center gap-2 rounded-full bg-white px-6 text-[13px] font-semibold text-[#0F1F4B] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] transition-colors hover:bg-white/90"
            >
              <span>View Detailed Reports</span>
              <FluidArrowRight
                size={17}
                strokeWidth={2}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </button>
          </div>
        </div>
      </section>

      {analyticsQuery.isError && !analyticsQuery.data && (
        <ContestQueryErrorBanner
          title="Unable to load performance summary"
          description="Your contest KPIs could not be fetched right now."
          onRetry={() => void analyticsQuery.refetch()}
          isRetrying={analyticsQuery.isFetching}
        />
      )}

      {leaderboardQuery.isError && !leaderboardQuery.data && (
        <ContestQueryErrorBanner
          title="Unable to load leaderboard placements"
          description="Top-3 placement badges and rank summaries may be incomplete until rankings load."
          onRetry={() => void leaderboardQuery.refetch()}
          isRetrying={leaderboardQuery.isFetching}
        />
      )}

      {/* Navigation Tabs */}
      <div
        className="flex flex-wrap items-center gap-9 border-b border-[#E2E8F0]"
        role="tablist"
        aria-label="Contest views"
      >
        {navTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "-mb-px inline-flex items-center gap-2 border-b-2 pb-3 text-[13px] font-semibold leading-[18px] transition-colors",
                active
                  ? "border-[#3546CA] text-[#3546CA]"
                  : "border-transparent text-[#475569] hover:text-[#3546CA]",
              )}
            >
              <TabIcon src={tab.icon} active={active} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === "explore" && (
        <>
          {/* Filter Bar */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <label className="relative flex h-[40px] flex-1 items-center rounded-full border border-[#E2E8F0] bg-white px-3.5">
              <img
                src="/contests/icon-search.svg"
                alt=""
                className="mr-2.5 size-[18px] shrink-0"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search contests by name, skill or tag..."
                className="w-full bg-transparent text-[13px] text-[#0F172A] placeholder:text-[#64748B] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex lg:items-center">
              <div className="relative">
                <select
                  aria-label="Filter by skill"
                  value={selectedSkill}
                    onChange={(e) => {
                      setSelectedSkill(e.target.value);
                      setPage(1);
                    }}
                  className="h-[40px] w-full appearance-none rounded-full border border-[#E2E8F0] bg-white pl-4 pr-9 text-[13px] font-semibold text-[#0F172A] focus:border-[#3546CA] focus:outline-none lg:w-auto lg:min-w-[115px]"
                >
                  <option value="all">All Skills</option>
                  {skillOptions.map((skill) => (
                    <option key={skill} value={skill}>
                      {skill}
                    </option>
                  ))}
                </select>
                <img
                  src="/contests/icon-chevron-down.svg"
                  alt=""
                  className="pointer-events-none absolute right-3 top-1/2 size-[18px] -translate-y-1/2"
                />
              </div>

              <div className="relative">
                <select
                  aria-label="Filter by difficulty"
                  value={selectedDifficulty}
                  onChange={(e) => {
                    setSelectedDifficulty(e.target.value as DifficultyFilter);
                    setPage(1);
                  }}
                  className="h-[40px] w-full appearance-none rounded-full border border-[#E2E8F0] bg-white pl-4 pr-9 text-[13px] font-semibold text-[#0F172A] focus:border-[#3546CA] focus:outline-none lg:w-auto"
                >
                  <option value="all">All Difficulty</option>
                  {difficultyOptions.map((difficulty) => (
                    <option key={difficulty} value={difficulty}>
                      {difficulty}
                    </option>
                  ))}
                </select>
                <img
                  src="/contests/icon-chevron-down.svg"
                  alt=""
                  className="pointer-events-none absolute right-3 top-1/2 size-[18px] -translate-y-1/2"
                />
              </div>

              <div className="relative">
                <select
                  aria-label="Filter by status"
                  value={selectedStatus}
                  onChange={(e) => {
                    setSelectedStatus(e.target.value as StatusFilter);
                    setPage(1);
                  }}
                  className="h-[40px] w-full appearance-none rounded-full border border-[#E2E8F0] bg-white pl-4 pr-9 text-[13px] font-semibold text-[#0F172A] focus:border-[#3546CA] focus:outline-none lg:w-auto"
                >
                  <option value="all">All Status</option>
                  <option value="ongoing">Live</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="completed">Completed</option>
                </select>
                <img
                  src="/contests/icon-chevron-down.svg"
                  alt=""
                  className="pointer-events-none absolute right-3 top-1/2 size-[18px] -translate-y-1/2"
                />
              </div>
            </div>
          </div>

          {/* Contest Cards Grid */}
          {contestsQuery.isError && contests.length === 0 ? (
            <div className="rounded-[16px] border border-[#FECACA] bg-[#FEF2F2] p-12 text-center shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)]">
              <AlertTriangle
                className="mx-auto size-10 text-[#DC2626]"
                aria-hidden="true"
              />
              <h2 className="mt-3 text-lg font-semibold text-[#991B1B]">
                Unable to load contests
              </h2>
              <p className="mt-1 text-sm text-[#B91C1C]">
                Something went wrong while fetching contests. Please try again.
              </p>
              <button
                type="button"
                onClick={() => void contestsQuery.refetch()}
                disabled={contestsQuery.isFetching}
                className="mt-4 inline-flex h-9 items-center gap-2 rounded-full border border-[#FCA5A5] bg-white px-5 text-[13px] font-semibold text-[#991B1B] transition-colors hover:bg-[#FEE2E2] disabled:opacity-60"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>{contestsQuery.isFetching ? "Retrying..." : "Retry"}</span>
              </button>
            </div>
          ) : filteredContests.length === 0 ? (
            <div className="rounded-[16px] border border-[#E2E8F0] bg-white p-12 text-center shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)]">
              <Trophy
                className="mx-auto size-10 text-[#3546CA]/60"
                aria-hidden="true"
              />
              <h2 className="mt-3 text-lg font-semibold text-[#0F172A]">
                No contests found
              </h2>
              <p className="mt-1 text-sm text-[#475569]">
                Try adjusting your search or filter criteria.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-x-4 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
              {filteredContests.map((contest) => {
                const isLive = contest.status === "ongoing";
                const illustrationSrc =
                  ILLUSTRATION_SRC[contest.illustration ?? "wireframe"];

                return (
                  <article
                    key={contest.id}
                    className="flex min-h-[213px] flex-col justify-between rounded-[16px] border border-[#E2E8F0] bg-white p-[21px] shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <ContestStatusBadge contest={contest} />
                        <h3 className="mt-2.5 truncate text-[16px] font-semibold leading-[22px] tracking-[-0.0063em] text-[#0F172A]">
                          {contest.title}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 min-h-[36px] text-[13px] leading-[18px] text-[#475569]">
                          {contest.subtitle ||
                            "Build your coding skills with real-world problem solving challenges."}
                        </p>
                      </div>

                      <div className="flex size-[80px] shrink-0 items-center justify-center">
                        <img
                          src={illustrationSrc}
                          alt=""
                          className="size-[78px] object-contain"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mt-3 flex items-center gap-3 border-t border-[#E3E3E3]/40 pt-2.5 text-[12px] font-medium leading-[16px] text-[#475569]">
                        <span className="inline-flex items-center gap-1">
                          <img
                            src="/contests/icon-clock.svg"
                            alt=""
                            className="size-[15px] object-contain"
                          />
                          {contest.durationMinutes} min
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <img
                            src="/contests/icon-problems.svg"
                            alt=""
                            className="size-[15px] object-contain"
                          />
                          {contest.problemsCount}{" "}
                          {contest.unitLabel ?? "Problems"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <img
                            src="/contests/icon-users.svg"
                            alt=""
                            className="size-[15px] object-contain"
                          />
                          {contest.participantsCount.toLocaleString()}
                        </span>
                      </div>

                      <div className="mt-3.5 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedContest(contest)}
                          className="inline-flex h-[32px] w-[149px] items-center justify-center rounded-full border border-[#3546CA] text-[11px] font-semibold leading-[14px] tracking-[0.0091em] text-[#3546CA] transition-colors hover:bg-[#E8EDFF]"
                        >
                          View Details
                        </button>

                        {isLive &&
                          (contest.isJoined ? (
                            <button
                              type="button"
                              onClick={() => setSelectedContest(contest)}
                              className="inline-flex h-[32px] w-[149px] items-center justify-center gap-1.5 rounded-full bg-[#E8EDFF] text-[11px] font-semibold leading-[14px] tracking-[0.0091em] text-[#3546CA]"
                            >
                              <CheckCircle2
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              Enrolled
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={joinMutation.isPending}
                              onClick={() => handleEnroll(contest)}
                              className="inline-flex h-[32px] w-[149px] items-center justify-center gap-1.5 rounded-full bg-[#3546CA] text-[11px] font-semibold leading-[14px] tracking-[0.0091em] text-white transition-colors hover:bg-[#2c3bb0] disabled:opacity-60"
                            >
                              <span>Enroll</span>
                              <img
                                src="/contests/icon-enroll-arrow.svg"
                                alt=""
                                className="size-4 object-contain"
                              />
                            </button>
                          ))}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {contestsQuery.data && contestsQuery.data.totalCount > contestsQuery.data.pageSize && (
            <nav aria-label="Contest pages" className="flex items-center justify-between gap-3 py-2">
              <p className="text-sm text-[#475569]">
                Showing {(contestsQuery.data.page - 1) * contestsQuery.data.pageSize + 1}–{Math.min(contestsQuery.data.page * contestsQuery.data.pageSize, contestsQuery.data.totalCount)} of {contestsQuery.data.totalCount}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page <= 1 || contestsQuery.isFetching}
                  className="rounded-full border border-[#E2E8F0] px-4 py-2 text-sm font-medium disabled:opacity-50"
                >Previous</button>
                <button
                  type="button"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={page * contestsQuery.data.pageSize >= contestsQuery.data.totalCount || contestsQuery.isFetching}
                  className="rounded-full border border-[#E2E8F0] px-4 py-2 text-sm font-medium disabled:opacity-50"
                >Next</button>
              </div>
            </nav>
          )}

          {/* Analytics and Recent Activity Section */}
          <div ref={analyticsRef}>
            <ContestAnalyticsSection onViewAllReports={handleOpenReports} />
          </div>
        </>
      )}

      {activeTab === "my-contests" && (
        myContestsQuery.isError && myContestRows.length === 0 ? (
          <ContestQueryErrorBanner
            title="Unable to load your contests"
            description="Your enrolled contests could not be fetched right now."
            onRetry={() => void myContestsQuery.refetch()}
            isRetrying={myContestsQuery.isFetching}
          />
        ) : (
          <MyContestsView
            rows={myContestRows}
            totalXp={analyticsQuery.data?.totalXp ?? 0}
            onViewReport={handleOpenReports}
          />
        )
      )}

      {activeTab === "my-contests" && myContestsQuery.data && myContestsQuery.data.totalCount > myContestsQuery.data.pageSize && (
        <nav aria-label="My contest pages" className="flex items-center justify-between gap-3 py-2">
          <p className="text-sm text-[#475569]">
            Showing {(myContestsQuery.data.page - 1) * myContestsQuery.data.pageSize + 1}–{Math.min(myContestsQuery.data.page * myContestsQuery.data.pageSize, myContestsQuery.data.totalCount)} of {myContestsQuery.data.totalCount}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMyPage((current) => Math.max(1, current - 1))}
              disabled={myPage <= 1 || myContestsQuery.isFetching}
              className="rounded-full border border-[#E2E8F0] px-4 py-2 text-sm font-medium disabled:opacity-50"
            >Previous</button>
            <button
              type="button"
              onClick={() => setMyPage((current) => current + 1)}
              disabled={myPage * myContestsQuery.data.pageSize >= myContestsQuery.data.totalCount || myContestsQuery.isFetching}
              className="rounded-full border border-[#E2E8F0] px-4 py-2 text-sm font-medium disabled:opacity-50"
            >Next</button>
          </div>
        </nav>
      )}

      {activeTab === "reports" && (
        <div ref={analyticsRef}>
          <ReportsAnalyticsView skillOptions={skillOptions} />
        </div>
      )}

      {/* Contest Details Dialog */}
      <Dialog
        open={selectedContest !== null}
        onOpenChange={(open) => !open && setSelectedContest(null)}
      >
        <DialogContent className="sm:max-w-[520px]">
          {selectedContest && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedContest.title}</DialogTitle>
                <DialogDescription>
                  {selectedContest.subtitle ||
                    "Timed coding contest with automated evaluation and live rankings."}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 text-sm text-[#374151]">
                <div className="grid grid-cols-2 gap-3 rounded-lg bg-[#F5F8FE] p-3.5">
                  <div>
                    <p className="text-xs text-[#6B7280]">Starts</p>
                    <p className="font-medium text-[#111827]">
                      {formatContestDate(selectedContest.startIso)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#6B7280]">Duration</p>
                    <p className="font-medium text-[#111827]">
                      {selectedContest.durationMinutes} minutes
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#6B7280]">
                      {selectedContest.unitLabel ?? "Problems"}
                    </p>
                    <p className="font-medium text-[#111827]">
                      {selectedContest.problemsCount}{" "}
                      {selectedContest.unitLabel ?? "Problems"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#6B7280]">Participants</p>
                    <p className="font-medium text-[#111827]">
                      {selectedContest.participantsCount.toLocaleString()}
                    </p>
                  </div>
                </div>
                {selectedContest.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {selectedContest.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#E8EDFF] px-3 py-1 text-xs font-medium text-[#3546CA]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
