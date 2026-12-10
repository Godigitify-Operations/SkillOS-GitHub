"use client";

import { useMemo, useState } from "react";
import { Award, CheckCircle2, Clock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useLearnerLeaderboardQuery } from "../hooks/use-learner-contests";
import { ContestQueryErrorBanner } from "./contest-query-error-banner";
import type { LearnerLeaderboardRow } from "@/services/learner-contests-api";

interface LeaderboardProfileItem {
  id: string;
  rank: number;
  name: string;
  initials: string;
  avatarBg: string;
  points: number;
  solvedCount: number;
  penaltySeconds: number;
  contestTitle: string;
  isCurrentUser: boolean;
}

const AVATAR_COLORS = [
  "#E0E7FF",
  "#DCFCE7",
  "#FEF3C7",
  "#FCE7F3",
  "#E0F2FE",
  "#F3E8FF",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "L";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatPenalty(seconds: number): string {
  if (seconds <= 0) return "0m";
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
}

function mapRowToProfile(row: LearnerLeaderboardRow, index: number): LeaderboardProfileItem {
  const points = row.totalScore;

  return {
    id: row.participantId,
    rank: row.rank,
    name: row.studentName,
    initials: getInitials(row.studentName),
    avatarBg: AVATAR_COLORS[index % AVATAR_COLORS.length],
    points,
    solvedCount: row.solvedCount,
    penaltySeconds: row.penaltySeconds,
    contestTitle: row.contestTitle || "Contest",
    isCurrentUser: row.isCurrentUser,
  };
}

function MedalBadge({ rank }: { rank: 1 | 2 | 3 }) {
  const src =
    rank === 1
      ? "/icons/contests/medal-gold.png"
      : rank === 2
        ? "/icons/contests/medal-silver.png"
        : "/icons/contests/medal-bronze.png";

  const size = rank === 1 ? "h-[41px] w-[52px]" : "h-[33px] w-[42px]";

  return <img src={src} alt="" className={cn(size, "object-contain")} />;
}

function AvatarCircle({
  initials,
  bg,
  sizeClass,
  ringClass,
  textClass,
}: {
  initials: string;
  bg: string;
  sizeClass: string;
  ringClass?: string;
  textClass?: string;
}) {
  return (
    <div
      style={{ backgroundColor: bg }}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-semibold text-[#1E293B]",
        sizeClass,
        ringClass,
        textClass,
      )}
    >
      {initials}
    </div>
  );
}

export function StudentLeaderboardSkeleton() {
  return (
    <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_412px]" aria-busy="true">
      <div className="overflow-hidden rounded-t-[51px] rounded-b-[55px] bg-white">
        <Skeleton className="h-[302px] w-full rounded-none" />
        <div className="space-y-4 p-6">
          {Array.from({ length: 5 }, (_, idx) => (
            <Skeleton key={idx} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      </div>
      <div className="space-y-6 rounded-[55px] bg-white p-8">
        <div className="flex items-center gap-4">
          <Skeleton className="size-24 rounded-full" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-6 w-24" />
          </div>
        </div>
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-56 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function StudentLeaderboardPage() {
  const [search, setSearch] = useState("");
  const [selectedContestId, setSelectedContestId] = useState("");
  const [page, setPage] = useState(1);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);

  const pageSize = 50;
  const leaderboardQuery = useLearnerLeaderboardQuery({
    contestId: selectedContestId || undefined,
    page,
    pageSize,
  });

  const contestOptions = leaderboardQuery.data?.contestOptions ?? [];
  const effectiveContestId = selectedContestId || contestOptions[0]?.id || "";

  const allProfiles = useMemo(
    () => (leaderboardQuery.data?.rows ?? []).map((row, idx) => mapRowToProfile(row, idx)),
    [leaderboardQuery.data?.rows],
  );

  const profiles = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return allProfiles;
    return allProfiles.filter((p) =>
      `${p.name} ${p.contestTitle}`.toLocaleLowerCase().includes(term),
    );
  }, [allProfiles, search]);

  const podium = useMemo(
    () => ({
      first: allProfiles[0] ?? null,
      second: allProfiles[1] ?? null,
      third: allProfiles[2] ?? null,
    }),
    [allProfiles],
  );

  const activeProfile = useMemo(() => {
    if (profiles.length === 0) return null;
    if (selectedProfileId) {
      const found = profiles.find((p) => p.id === selectedProfileId);
      if (found) return found;
    }
    return profiles[0];
  }, [profiles, selectedProfileId]);

  if (leaderboardQuery.isLoading) {
    return <StudentLeaderboardSkeleton />;
  }

  if (leaderboardQuery.isError && !leaderboardQuery.data) {
    return (
      <ContestQueryErrorBanner
        title="Unable to load contest leaderboard"
        description="Rankings could not be fetched right now. Please try again."
        onRetry={() => void leaderboardQuery.refetch()}
        isRetrying={leaderboardQuery.isFetching}
      />
    );
  }

  return (
    <div className="w-full">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_412px]">
        {/* Left Leaderboard Column */}
        <section className="overflow-hidden rounded-t-[51px] rounded-b-[55px] border border-[#EAECF4] bg-white shadow-[0_2px_8px_rgba(17,24,39,0.04)]">
          {/* Podium Banner */}
          <div
            className="flex min-h-[302px] items-end justify-center px-6 pt-9 sm:px-10"
            style={{
              background: "linear-gradient(138deg, #3446CA 0%, #139C49 100%)",
            }}
          >
            {allProfiles.length === 0 ? (
              <div className="my-auto flex flex-col items-center justify-center py-8 text-center text-white">
                <img
                  src="/contests/icon-trophy-white.svg"
                  alt=""
                  className="mb-3 size-10 object-contain opacity-90"
                />
                <p className="text-base font-semibold text-white">No leaderboard rankings yet</p>
                <p className="mt-1.5 text-xs text-white/80">
                  Join and submit in a contest to appear on the podium.
                </p>
              </div>
            ) : (
              <div className="flex w-full max-w-[660px] items-end justify-center gap-4 sm:gap-6">
                {/* Rank #2 */}
                {podium.second && (
                  <button
                    type="button"
                    onClick={() => setSelectedProfileId(podium.second!.id)}
                    className="group flex flex-1 flex-col items-center focus:outline-none"
                  >
                    <div className="mb-2.5">
                      <AvatarCircle
                        initials={podium.second.initials}
                        bg={podium.second.avatarBg}
                        sizeClass="size-16"
                        ringClass="border-2 border-white shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1)] group-hover:scale-105 transition-transform"
                        textClass="text-lg"
                      />
                    </div>
                    <span className="max-w-[136px] truncate text-[13px] font-semibold leading-[18px] text-white">
                      {podium.second.name}
                    </span>
                    <span className="mb-3 text-[11px] leading-[16.5px] text-white/80">
                      Rank: {podium.second.rank}
                    </span>
                    <div className="flex h-[116px] w-full max-w-[132px] flex-col items-center justify-center rounded-t-[28px] border-x border-t border-white/25 bg-[#F76E17]">
                      <MedalBadge rank={2} />
                      <span className="text-[28px] font-bold leading-[38px] text-white">2</span>
                    </div>
                  </button>
                )}

                {/* Rank #1 (Elevated Center) */}
                {podium.first && (
                  <button
                    type="button"
                    onClick={() => setSelectedProfileId(podium.first!.id)}
                    className="group flex flex-1 flex-col items-center focus:outline-none"
                  >
                    <div className="mb-2.5">
                      <AvatarCircle
                        initials={podium.first.initials}
                        bg={podium.first.avatarBg}
                        sizeClass="size-20"
                        ringClass="border-2 border-white shadow-[0_10px_15px_-3px_rgba(0,0,0,0.12)] group-hover:scale-105 transition-transform"
                        textClass="text-xl"
                      />
                    </div>
                    <span className="max-w-[150px] truncate text-[13px] font-semibold leading-[18px] text-white">
                      {podium.first.name}
                    </span>
                    <span className="mb-3 text-[11px] leading-[16.5px] text-white/80">
                      Rank: {podium.first.rank}
                    </span>
                    <div className="flex h-[134px] w-full max-w-[148px] flex-col items-center justify-center rounded-t-[28px] border-x border-t border-white/25 bg-[#F76E17]">
                      <MedalBadge rank={1} />
                      <span className="text-[32px] font-bold leading-[44px] text-white">1</span>
                    </div>
                  </button>
                )}

                {/* Rank #3 */}
                {podium.third && (
                  <button
                    type="button"
                    onClick={() => setSelectedProfileId(podium.third!.id)}
                    className="group flex flex-1 flex-col items-center focus:outline-none"
                  >
                    <div className="mb-2.5">
                      <AvatarCircle
                        initials={podium.third.initials}
                        bg={podium.third.avatarBg}
                        sizeClass="size-16"
                        ringClass="border-2 border-white shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1)] group-hover:scale-105 transition-transform"
                        textClass="text-lg"
                      />
                    </div>
                    <span className="max-w-[136px] truncate text-[13px] font-semibold leading-[18px] text-white">
                      {podium.third.name}
                    </span>
                    <span className="mb-3 text-[11px] leading-[16.5px] text-white/80">
                      Rank: {podium.third.rank}
                    </span>
                    <div className="flex h-[102px] w-full max-w-[132px] flex-col items-center justify-center rounded-t-[28px] border-x border-t border-white/25 bg-[#F76E17]">
                      <MedalBadge rank={3} />
                      <span className="text-[28px] font-bold leading-[38px] text-white">3</span>
                    </div>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Search & Contest Filter Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAECF4] bg-white px-4 py-2">
            <div className="flex min-w-[200px] flex-1 items-center">
              <img
                src="/contests/icon-search.svg"
                alt=""
                className="mr-3 size-4 shrink-0"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search displayed participants"
                className="w-full bg-transparent text-[12px] text-[#2D2E49] placeholder:text-[#8C8FA3]/80 focus:outline-none"
              />
            </div>

            {contestOptions.length > 0 && (
              <select
                aria-label="Filter by contest"
                value={effectiveContestId}
                onChange={(e) => {
                  setSelectedContestId(e.target.value);
                  setSelectedProfileId(null);
                  setPage(1);
                }}
                className="h-8 max-w-[220px] rounded-full border border-[#EAECF4] bg-[#F8FAFC] px-3 text-[12px] font-medium text-[#2D2E49] focus:border-[#3546CA] focus:outline-none"
              >
                <option value="" disabled>Select a contest</option>
                {contestOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Ranked List */}
          <div>
            {profiles.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-[#8C8FA3]">
                {search.trim()
                  ? `No participants match "${search.trim()}".`
                  : "No ranked participants available yet."}
              </div>
            ) : (
              profiles.map((person, index) => {
                const isSelected = activeProfile?.id === person.id;
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => setSelectedProfileId(person.id)}
                    className={cn(
                      "flex h-[77px] w-full items-center justify-between px-6 text-left transition-colors",
                      index > 0 && "border-t border-[#F0F2F8]",
                      isSelected ? "bg-[#F5F8FE]" : "bg-white hover:bg-[#F9FAFD]",
                    )}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-[4px] bg-[#F3F4F9] text-[13px] font-semibold text-[#4A4D68]">
                        {person.rank}
                      </span>
                      <AvatarCircle
                        initials={person.initials}
                        bg={person.avatarBg}
                        sizeClass="size-11"
                        textClass="text-sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[14px] font-semibold leading-[21px] text-[#2D2E49]">
                            {person.name}
                          </span>
                          {person.isCurrentUser && (
                            <span className="shrink-0 rounded-full bg-[#3546CA] px-2 py-0.5 text-[10px] font-semibold text-white">
                              You
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[12px] leading-[18px] text-[#8C8FA3]">
                          {person.contestTitle} ·{" "}
                          <span className="font-medium text-[#2D2E49]">
                            {person.points} Points
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right text-[12px] font-medium text-[#6E7187]">
                      <span>{person.solvedCount} solved</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {(leaderboardQuery.data?.totalCount ?? 0) > pageSize && (
            <div className="flex items-center justify-between border-t border-[#EAECF4] px-6 py-3 text-xs text-[#6E7187]">
              <span>
                Page {page} of {Math.max(1, Math.ceil((leaderboardQuery.data?.totalCount ?? 0) / pageSize))}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-full border border-[#EAECF4] px-3 py-1 font-medium text-[#2D2E49] hover:bg-[#F8FAFC] disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= Math.ceil((leaderboardQuery.data?.totalCount ?? 0) / pageSize)}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-full border border-[#EAECF4] px-3 py-1 font-medium text-[#2D2E49] hover:bg-[#F8FAFC] disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right Detail Panel */}
        <aside className="rounded-[55px] border border-[#EAECF4] bg-white p-8 shadow-[0_2px_8px_rgba(17,24,39,0.04)]">
          {!activeProfile ? (
            <div className="py-16 text-center text-sm text-[#8C8FA3]">
              Select a participant to view their contest breakdown.
            </div>
          ) : (
            <>
              {/* Profile Header */}
              <div className="flex items-center gap-4 border-b border-black/[0.14] pb-5">
                <AvatarCircle
                  initials={activeProfile.initials}
                  bg={activeProfile.avatarBg}
                  sizeClass="size-24"
                  ringClass="border border-[#EAECF4]"
                  textClass="text-2xl"
                />
                <div className="min-w-0">
                  <h2 className="truncate text-[20px] font-semibold leading-[30px] text-[#2D2E49]">
                    {activeProfile.name}
                  </h2>
                  <div className="relative mt-1.5 inline-flex items-center">
                    <span
                      aria-hidden="true"
                      className="absolute -left-2.5 top-1.5 h-[22px] w-3 bg-[#0E8D63]"
                      style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%, 45% 50%)" }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -right-2.5 top-1.5 h-[22px] w-3 bg-[#0E8D63]"
                      style={{ clipPath: "polygon(0 0, 100% 0, 55% 50%, 100% 100%, 0 100%)" }}
                    />
                    <span className="relative z-10 inline-flex items-center rounded-[3px] bg-[#12AC79] px-7 py-1 text-[12px] font-medium text-white shadow-[0_2px_6px_rgba(75,80,230,0.25)]">
                      Rank : {activeProfile.rank}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-1" aria-label="3 out of 3 stars">
                    {Array.from({ length: 3 }, (_, idx) => (
                      <img
                        key={idx}
                        src="/icons/contests/star.svg"
                        alt=""
                        className="size-4 object-contain"
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Contest Context */}
              <div className="mt-5">
                <h3 className="text-[15px] font-semibold leading-[22.5px] text-[#2D2E49]">
                  Contest Performance
                </h3>
                <p className="mt-1 text-[13px] text-[#6E7187]">
                  {activeProfile.contestTitle}
                </p>
              </div>

              {/* Performance Metrics Grid */}
              <div className="mt-4 grid grid-cols-2 gap-3.5">
                <div className="rounded-[12px] border border-[#4B50E6]/20 bg-[#FEF4E1] p-3.5">
                  <div className="flex items-center gap-2 text-[#B45309]">
                    <Award className="size-4" aria-hidden="true" />
                    <span className="text-xs font-semibold">Total Score</span>
                  </div>
                  <p className="mt-1.5 text-lg font-bold text-[#2D2E49]">
                    {activeProfile.points} pts
                  </p>
                </div>

                <div className="rounded-[12px] border border-[#4B50E6]/20 bg-[#E5F7EC] p-3.5">
                  <div className="flex items-center gap-2 text-[#11803A]">
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    <span className="text-xs font-semibold">Problems Solved</span>
                  </div>
                  <p className="mt-1.5 text-lg font-bold text-[#2D2E49]">
                    {activeProfile.solvedCount}
                  </p>
                </div>

                <div className="col-span-2 rounded-[12px] border border-[#4B50E6]/20 bg-[#E5EFFE] p-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[#3546CA]">
                      <Clock className="size-4" aria-hidden="true" />
                      <span className="text-xs font-semibold">Time Penalty</span>
                    </div>
                    <span className="text-sm font-bold text-[#2D2E49]">
                      {formatPenalty(activeProfile.penaltySeconds)}
                    </span>
                  </div>
                </div>
              </div>

            </>
          )}
        </aside>
      </div>
    </div>
  );
}
