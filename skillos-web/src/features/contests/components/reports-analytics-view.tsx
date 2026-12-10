"use client";

import { useMemo, useState } from "react";
import type { ReportsHistoryRow } from "../data/types";
import { useLearnerContestAnalyticsQuery } from "../hooks/use-learner-contests";
import { formatShortDate } from "../utils/map-learner-contests";
import { ContestQueryErrorBanner } from "./contest-query-error-banner";
import { cn } from "@/lib/utils";
import { comingSoon } from "@/lib/coming-soon";

function ScoreProgressionChart({
  points,
}: {
  points: Array<{ month: string; value: number }>;
}) {
  const width = 560;
  const height = 210;
  const padLeft = 42;
  const padRight = 22;
  const padTop = 24;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const minY = 20;
  const maxY = 100;
  const yTicks = [20, 40, 60, 80, 100];

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (points.length - 1)) * plotW;
    const clamped = Math.max(minY, Math.min(maxY, pt.value));
    const y = padTop + plotH - ((clamped - minY) / (maxY - minY)) * plotH;
    return { ...pt, x, y };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : "";

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-[210px] w-full overflow-visible"
      role="img"
      aria-label="Score progression chart from June to November"
    >
      <defs>
        <linearGradient id="scoreProgressionGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(53, 70, 202, 0.24)" />
          <stop offset="100%" stopColor="rgba(53, 70, 202, 0.02)" />
        </linearGradient>
      </defs>

      {yTicks.map((tick) => {
        const y = padTop + plotH - ((tick - minY) / (maxY - minY)) * plotH;
        return (
          <g key={tick}>
            <line
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="#E2E8F0"
              strokeWidth={1}
              strokeDasharray={tick === 20 ? undefined : "3 3"}
            />
            <text
              x={padLeft - 8}
              y={y + 4}
              textAnchor="end"
              fill="#64748B"
              fontSize="11"
            >
              {tick}%
            </text>
          </g>
        );
      })}

      {areaPath && <path d={areaPath} fill="url(#scoreProgressionGrad)" />}
      {linePath && (
        <path
          d={linePath}
          fill="none"
          stroke="#3546CA"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {coords.map((c) => (
        <circle
          key={c.month}
          cx={c.x}
          cy={c.y}
          r={4.5}
          fill="#FFFFFF"
          stroke="#3546CA"
          strokeWidth={2.5}
        />
      ))}

      {coords.map((c) => (
        <text
          key={`lbl-${c.month}`}
          x={c.x}
          y={height - 6}
          textAnchor="middle"
          fill="#64748B"
          fontSize="11"
        >
          {c.month}
        </text>
      ))}
    </svg>
  );
}

export function ReportsAnalyticsView({
  skillOptions = [],
}: {
  skillOptions?: string[];
}) {
  const [timeframe, setTimeframe] = useState("6m");
  const [skillTrack, setSkillTrack] = useState("all");

  const analyticsQuery = useLearnerContestAnalyticsQuery({
    range: timeframe,
    skillTrack,
  });
  const liveData = analyticsQuery.data;

  const filteredReports: ReportsHistoryRow[] = useMemo(() => {
    if (!liveData) return [];
    return liveData.recentReports.map((r) => ({
      id: r.contestId,
      contestTitle: r.title,
      category: r.category,
      attemptDate: formatShortDate(r.attemptDateIso),
      position:
        r.rank === 1
          ? "1st Place"
          : r.rank === 2
            ? "2nd Place"
            : r.rank === 3
              ? "3rd Place"
              : "Participated",
      positionTone:
        r.rank === 1 || r.rank === 3
          ? "amber"
          : r.rank === 2
            ? "slate"
            : "lavender",
      participants: r.participantsCount.toLocaleString(),
      score: r.scorePercent,
      accuracy: r.accuracyPercent,
      solved: `${r.solvedCount} / ${r.problemsCount}`,
      status: "Completed",
    }));
  }, [liveData]);

  const progressionPoints = useMemo(() => {
    if (!liveData) return [];
    return liveData.monthlySeries.map((m) => ({
      month: m.month,
      value: m.averageScorePercent,
    }));
  }, [liveData]);

  const skillMasteryList = useMemo(() => {
    if (!liveData) return [];
    const palette = [
      { textColor: "#11803A", barColor: "#16A34A" },
      { textColor: "#3546CA", barColor: "#3546CA" },
      { textColor: "#3546CA", barColor: "#5B72F0" },
      { textColor: "#B45309", barColor: "#F59E0B" },
    ];
    return liveData.skillMastery.map((s, idx) => ({
      id: `live-skill-${idx}`,
      label: s.skill,
      percent: s.accuracyPercent,
      ...palette[idx % palette.length],
    }));
  }, [liveData]);

  const kpis = liveData
    ? {
        avgScore: `${liveData.averageScorePercent}%`,
        avgSub:
          liveData.completedCount > 0
            ? `${liveData.completedCount} completed contests`
            : "No completed contests yet",
        bestRank: liveData.bestRankLabel,
        bestRankSub: liveData.bestRankContext,
        accuracy: `${liveData.overallAccuracyPercent}%`,
        accuracySub: `${liveData.totalSolvedCount} / ${liveData.totalProblemsCount} problems solved`,
        xp: `${liveData.totalXp.toLocaleString()} XP`,
        xpSub: `${liveData.winsCount} Wins • ${liveData.top3Count} Top-3 Finishes`,
        peakBadge:
          liveData.peakScorePercent > 0
            ? `↑ ${liveData.peakScorePercent}% Peak`
            : "0% Peak",
      }
    : analyticsQuery.isError
      ? {
          avgScore: "—",
          avgSub: "Failed to load",
          bestRank: "—",
          bestRankSub: "Failed to load",
          accuracy: "—",
          accuracySub: "Failed to load",
          xp: "—",
          xpSub: "Failed to load",
          peakBadge: "—",
        }
      : {
          avgScore: "0%",
          avgSub: "No completed contests yet",
          bestRank: "—",
          bestRankSub: "No completed contests yet",
          accuracy: "0%",
          accuracySub: "0 / 0 problems solved",
          xp: "0 XP",
          xpSub: "0 Wins • 0 Top-3 Finishes",
          peakBadge: "0% Peak",
        };

  const handleViewReport = (row: ReportsHistoryRow) => {
    comingSoon(`Performance report for ${row.contestTitle}`);
  };

  return (
    <div className="space-y-5">
      {analyticsQuery.isError && !analyticsQuery.data && (
        <ContestQueryErrorBanner
          title="Unable to load detailed reports and analytics"
          description="Your score progression, skill mastery, and contest history could not be fetched."
          onRetry={() => void analyticsQuery.refetch()}
          isRetrying={analyticsQuery.isFetching}
        />
      )}
      {/* Filters Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              aria-label="Timeframe"
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="h-[34px] appearance-none rounded-full border border-[#E2E8F0] bg-white pl-3.5 pr-9 text-[12px] font-medium text-[#0F172A] focus:border-[#3546CA] focus:outline-none"
            >
              <option value="6m">Last 6 Months</option>
              <option value="3m">Last 3 Months</option>
              <option value="1y">This Year</option>
            </select>
            <img
              src="/contests/icon-chevron-down.svg"
              alt=""
              className="pointer-events-none absolute right-2.5 top-1/2 size-[16px] -translate-y-1/2"
            />
          </div>

          <div className="relative">
            <select
              aria-label="Filter by skill track"
              value={skillTrack}
              onChange={(e) => setSkillTrack(e.target.value)}
              className="h-[34px] appearance-none rounded-full border border-[#E2E8F0] bg-white pl-3.5 pr-9 text-[12px] font-medium text-[#0F172A] focus:border-[#3546CA] focus:outline-none"
            >
              <option value="all">All Skill Tracks</option>
              {skillOptions.map((skill) => (
                <option key={skill} value={skill}>
                  {skill}
                </option>
              ))}
            </select>
            <img
              src="/contests/icon-chevron-down.svg"
              alt=""
              className="pointer-events-none absolute right-2.5 top-1/2 size-[16px] -translate-y-1/2"
            />
          </div>
        </div>

        {analyticsQuery.dataUpdatedAt > 0 && (
          <p className="text-[12px] font-medium text-[#475569]">
            Updated {formatShortDate(new Date(analyticsQuery.dataUpdatedAt).toISOString())}
          </p>
        )}
      </div>

      {/* 4 Top Analytics KPIs */}
      <section
        aria-label="Analytics KPIs"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="flex flex-col justify-between gap-2 rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[#475569]">
              Average Contest Score
            </span>
            <span className="flex size-8 items-center justify-center rounded-[12px] bg-[#E8EDFF]">
              <img
                src="/contests/ra-avg-score.svg"
                alt=""
                className="size-[16px] object-contain"
              />
            </span>
          </div>
          <p className="text-[26px] font-bold leading-[32px] tracking-[-0.015em] text-[#0F172A]">
            {kpis.avgScore}
          </p>
          <p className="text-[11px] font-semibold text-[#11803A]">
            {kpis.avgSub}
          </p>
        </div>

        <div className="flex flex-col justify-between gap-2 rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[#475569]">
              Best Rank Achieved
            </span>
            <span className="flex size-8 items-center justify-center rounded-[12px] bg-[#FFF7E6]">
              <img
                src="/contests/ra-best-rank.svg"
                alt=""
                className="size-[16px] object-contain"
              />
            </span>
          </div>
          <p className="text-[26px] font-bold leading-[32px] tracking-[-0.015em] text-[#0F172A]">
            {kpis.bestRank}
          </p>
          <p className="text-[11px] font-semibold text-[#64748B]">
            {kpis.bestRankSub}
          </p>
        </div>

        <div className="flex flex-col justify-between gap-2 rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[#475569]">
              Overall Accuracy
            </span>
            <span className="flex size-8 items-center justify-center rounded-[12px] bg-[#E6F7EF]">
              <img
                src="/contests/ra-accuracy.svg"
                alt=""
                className="size-[16px] object-contain"
              />
            </span>
          </div>
          <p className="text-[26px] font-bold leading-[32px] tracking-[-0.015em] text-[#11803A]">
            {kpis.accuracy}
          </p>
          <p className="text-[11px] font-semibold text-[#64748B]">
            {kpis.accuracySub}
          </p>
        </div>

        <div className="flex flex-col justify-between gap-2 rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[#475569]">
              Total Points &amp; XP
            </span>
            <span className="flex size-8 items-center justify-center rounded-[12px] bg-[#F3E8FF]">
              <img
                src="/contests/ra-total-xp.svg"
                alt=""
                className="size-[16px] object-contain"
              />
            </span>
          </div>
          <p className="text-[26px] font-bold leading-[32px] tracking-[-0.015em] text-[#3546CA]">
            {kpis.xp}
          </p>
          <p className="text-[11px] font-semibold text-[#B45309]">
            {kpis.xpSub}
          </p>
        </div>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Score & Ranking Progression */}
        <div className="flex flex-col justify-between gap-3 rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)] lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold leading-[22px] tracking-[-0.0063em] text-[#0F172A]">
                Score &amp; Ranking Progression
              </h2>
              <p className="text-[13px] leading-[18px] text-[#475569]">
                Average contest score (%) over the last 6 months
              </p>
            </div>
            <span className="rounded-full bg-[#E6F7EF] px-2.5 py-1 text-[11px] font-semibold leading-[14px] text-[#11803A]">
              {kpis.peakBadge}
            </span>
          </div>

          <ScoreProgressionChart points={progressionPoints} />
        </div>

        {/* Right: Skill-wise Accuracy & Mastery */}
        <div className="flex flex-col justify-between gap-3 rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)] lg:col-span-5">
          <div>
            <h2 className="text-[16px] font-semibold leading-[22px] tracking-[-0.0063em] text-[#0F172A]">
              Skill-wise Accuracy &amp; Mastery
            </h2>
            <p className="text-[13px] leading-[18px] text-[#475569]">
              Performance across completed contest tracks
            </p>
          </div>

          {skillMasteryList.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-8 text-center text-[13px] text-[#64748B]">
              Complete a contest to see skill-wise accuracy.
            </div>
          ) : (
            <div className="grid flex-1 grid-cols-2 gap-4 py-1">
              {skillMasteryList.map((skill) => {
              const radius = 30;
              const circumference = 2 * Math.PI * radius;
              const dashLength = (skill.percent / 100) * circumference;

              return (
                <div
                  key={skill.id}
                  className="flex flex-col items-center justify-center gap-2 rounded-[12px] border border-[#E2E8F0]/80 bg-[#F8FAFC]/60 p-3 text-center"
                >
                  <div className="relative flex size-[76px] items-center justify-center">
                    <svg viewBox="0 0 76 76" className="size-[76px] -rotate-90">
                      <circle
                        cx="38"
                        cy="38"
                        r={radius}
                        fill="none"
                        stroke="#E2E8F0"
                        strokeWidth="7"
                      />
                      <circle
                        cx="38"
                        cy="38"
                        r={radius}
                        fill="none"
                        stroke={skill.barColor}
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={`${dashLength} ${circumference}`}
                      />
                    </svg>
                    <span
                      className="absolute text-[14px] font-bold leading-none"
                      style={{ color: skill.textColor }}
                    >
                      {skill.percent}%
                    </span>
                  </div>
                  <p className="text-[12px] font-medium leading-[15px] text-[#0F172A]">
                    {skill.label}
                  </p>
                </div>
              );
            })}
            </div>
          )}
        </div>
      </section>

      {/* Contest History & Performance Reports Table */}
      <section className="overflow-hidden rounded-[16px] border border-[#E2E8F0] bg-white shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-4">
          <h2 className="text-[16px] font-semibold leading-[22px] tracking-[-0.0063em] text-[#0F172A]">
            Contest History &amp; Performance Reports
          </h2>
          <span className="text-[12px] font-medium text-[#475569]">
            {filteredReports.length} recent completed reports
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left">
            <thead>
              <tr className="h-[41px] border-b border-[#E2E8F0] bg-[#F8FAFC] text-[12px] font-medium leading-[16px] text-[#475569]">
                <th className="px-4 py-2.5 font-medium">Contest &amp; Category</th>
                <th className="px-3 py-2.5 font-medium">Attempt Date</th>
                <th className="px-3 py-2.5 font-medium">Position</th>
                <th className="px-3 py-2.5 font-medium">Participants</th>
                <th className="px-3 py-2.5 font-medium">Score</th>
                <th className="px-3 py-2.5 font-medium">Accuracy</th>
                <th className="px-3 py-2.5 font-medium">Solved</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 text-center font-medium">Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredReports.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-10 text-center text-[13px] text-[#64748B]"
                  >
                    No completed contest reports yet.
                  </td>
                </tr>
              ) : (
                filteredReports.map((row) => (
                <tr key={row.id} className="h-[57px] hover:bg-[#F8FAFC]/60">
                  <td className="px-4 py-2.5">
                    <p className="text-[13px] font-semibold leading-[18px] text-[#0F172A]">
                      {row.contestTitle}
                    </p>
                    <p className="text-[11px] font-semibold leading-[14px] text-[#64748B]">
                      {row.category}
                    </p>
                  </td>
                  <td className="px-3 py-2.5 text-[13px] text-[#0F172A] whitespace-nowrap">
                    {row.attemptDate}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-[14px]",
                        row.positionTone === "amber" &&
                          "bg-[#FFF7E6] text-[#B45309]",
                        row.positionTone === "slate" &&
                          "bg-[#F1F5F9] text-[#475569]",
                        row.positionTone === "lavender" &&
                          "bg-[#F3E8FF] text-[#6D28D9]",
                      )}
                    >
                      {row.position}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-[13px] text-[#0F172A] whitespace-nowrap">
                    {row.participants}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span
                      className={cn(
                        "text-[13px] font-semibold",
                        row.score >= 90 ? "text-[#11803A]" : "text-[#0F172A]",
                      )}
                    >
                      {row.score}%
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-[13px] text-[#0F172A] whitespace-nowrap">
                    {row.accuracy}%
                  </td>
                  <td className="px-3 py-2.5 text-[13px] text-[#0F172A] whitespace-nowrap">
                    {row.solved}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span className="inline-flex items-center rounded-full bg-[#E6F7EF] px-2.5 py-0.5 text-[11px] font-semibold leading-[14px] text-[#11803A]">
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleViewReport(row)}
                      className="inline-flex items-center justify-center rounded-full bg-[#E8EDFF] px-3.5 py-1.5 text-[12px] font-semibold text-[#3546CA] transition-colors hover:bg-[#dce4ff]"
                    >
                      View Report
                    </button>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
