"use client";

import { useState } from "react";
import type {
  ContestAnalyticsRangeData,
  RecentContestActivityItem,
} from "../data/types";
import { useLearnerContestAnalyticsQuery } from "../hooks/use-learner-contests";
import { formatShortDate } from "../utils/map-learner-contests";
import { ContestQueryErrorBanner } from "./contest-query-error-banner";
import { cn } from "@/lib/utils";

function ContestActivityChart({ data }: { data: ContestAnalyticsRangeData }) {
  const width = 260;
  const height = 132;
  const padLeft = 24;
  const padRight = 14;
  const padTop = 22;
  const padBottom = 20;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const maxY = Math.max(10, ...data.points.map((p) => p.value));
  const yTicks = [0, 2, 4, 6, 8, 10];

  const coords = data.points.map((pt, idx) => {
    const x =
      data.points.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (data.points.length - 1)) * plotW;
    const clamped = Math.min(pt.value, maxY);
    const y = padTop + plotH - (clamped / maxY) * plotH;
    return { ...pt, x, y };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : "";

  const lastPoint = coords[coords.length - 1];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-[136px] w-full overflow-visible"
      role="img"
      aria-label="Contest activity chart"
    >
      <defs>
        <linearGradient id="contestActivityGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(53, 70, 202, 0.28)" />
          <stop offset="100%" stopColor="rgba(59, 130, 246, 0.05)" />
        </linearGradient>
      </defs>

      {yTicks.map((tick) => {
        const y = padTop + plotH - (tick / maxY) * plotH;
        return (
          <g key={tick}>
            <line
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="#E2E8F0"
              strokeWidth={0.75}
              strokeDasharray={tick === 0 ? undefined : "2 2"}
            />
            <text
              x={padLeft - 6}
              y={y + 3}
              textAnchor="end"
              fill="#64748B"
              fontSize="8"
            >
              {tick}
            </text>
          </g>
        );
      })}

      {areaPath && <path d={areaPath} fill="url(#contestActivityGrad)" />}
      {linePath && (
        <path
          d={linePath}
          fill="none"
          stroke="#3546CA"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {coords.map((c) => (
        <circle
          key={c.month}
          cx={c.x}
          cy={c.y}
          r={2.8}
          fill="#FFFFFF"
          stroke="#3546CA"
          strokeWidth={1.75}
        />
      ))}

      {lastPoint && (
        <g transform={`translate(${lastPoint.x - 10}, ${Math.max(2, lastPoint.y - 21)})`}>
          <rect width="20" height="15" rx="4" fill="#6D28D9" />
          <text
            x="10"
            y="10.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="8.5"
            fontWeight="700"
          >
            {lastPoint.value}
          </text>
        </g>
      )}

      {coords.map((c) => (
        <text
          key={`lbl-${c.month}`}
          x={c.x}
          y={height - 4}
          textAnchor="middle"
          fill="#64748B"
          fontSize="8"
        >
          {c.month}
        </text>
      ))}
    </svg>
  );
}

function ResultsDonutChart({ data }: { data: ContestAnalyticsRangeData }) {
  const total = Math.max(1, data.wonCount + data.top3Count + data.participatedCount);
  const radius = 48;
  const circumference = 2 * Math.PI * radius;

  const wonLen = (data.wonCount / total) * circumference;
  const top3Len = (data.top3Count / total) * circumference;
  const partLen = (data.participatedCount / total) * circumference;

  const wonPct = Math.round((data.wonCount / total) * 100);
  const top3Pct = Math.round((data.top3Count / total) * 100);
  const partPct = Math.round((data.participatedCount / total) * 100);

  return (
    <div className="flex flex-col justify-between gap-4">
      <div className="flex items-center justify-center py-3">
        <div
          className="relative flex items-center justify-center"
          style={{ width: 128, height: 128 }}
        >
          <svg
            viewBox="0 0 128 128"
            width={128}
            height={128}
            className="size-[128px] -rotate-90"
          >
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="16"
            />
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke="#16A34A"
              strokeWidth="16"
              strokeDasharray={`${wonLen} ${circumference}`}
              strokeDashoffset={0}
            />
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke="#7047EB"
              strokeWidth="16"
              strokeDasharray={`${top3Len} ${circumference}`}
              strokeDashoffset={-wonLen}
            />
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke="#5B72F0"
              strokeWidth="16"
              strokeDasharray={`${partLen} ${circumference}`}
              strokeDashoffset={-(wonLen + top3Len)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[22px] font-bold leading-[22px] tracking-[-0.0136em] text-[#0F172A]">
              {data.totalAttempted}
            </span>
            <span className="mt-0.5 text-[11px] font-semibold leading-[14px] tracking-[0.0091em] text-[#64748B]">
              Attempted
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[12px]">
          <span className="inline-flex items-center gap-2 font-medium text-[#475569]">
            <span
              className="size-[10px] shrink-0 rounded-full"
              style={{ width: 10, height: 10, backgroundColor: "#16A34A" }}
            />
            Won
          </span>
          <span className="font-semibold text-[#0F172A]">
            {data.wonCount} ({wonPct}%)
          </span>
        </div>
        <div className="flex items-center justify-between text-[12px]">
          <span className="inline-flex items-center gap-2 font-medium text-[#475569]">
            <span
              className="size-[10px] shrink-0 rounded-full"
              style={{ width: 10, height: 10, backgroundColor: "#7047EB" }}
            />
            Top 3
          </span>
          <span className="font-semibold text-[#0F172A]">
            {data.top3Count} ({top3Pct}%)
          </span>
        </div>
        <div className="flex items-center justify-between text-[12px]">
          <span className="inline-flex items-center gap-2 font-medium text-[#475569]">
            <span
              className="size-[10px] shrink-0 rounded-full"
              style={{ width: 10, height: 10, backgroundColor: "#5B72F0" }}
            />
            Participated
          </span>
          <span className="font-semibold text-[#0F172A]">
            {data.participatedCount} ({partPct}%)
          </span>
        </div>
      </div>
    </div>
  );
}

export function ContestAnalyticsSection({
  onViewAllReports,
}: {
  onViewAllReports?: () => void;
}) {
  const [rangeKey, setRangeKey] = useState<string>("6m");
  const analyticsQuery = useLearnerContestAnalyticsQuery({ range: rangeKey });
  const liveData = analyticsQuery.data;

  const rangeLabels: Record<string, string> = {
    "6m": "Last 6 Months",
    "3m": "Last 3 Months",
    "1y": "This Year",
  };

  const currentRange: ContestAnalyticsRangeData = liveData
    ? {
        label: rangeLabels[rangeKey] ?? "Last 6 Months",
        totalAttempted: liveData.attemptedCount,
        growthBadge:
          liveData.growthPercent > 0
            ? `↑ +${liveData.growthPercent}%`
            : liveData.growthPercent < 0
              ? `↓ ${liveData.growthPercent}%`
              : "0%",
        points: liveData.monthlySeries.map((m) => ({
          month: m.month,
          value: m.attemptedCount,
        })),
        wonCount: liveData.winsCount,
        top3Count: liveData.top3Count,
        participatedCount: liveData.participatedOnlyCount,
      }
    : {
        label: rangeLabels[rangeKey] ?? "Last 6 Months",
        totalAttempted: 0,
        growthBadge: "0%",
        points: [],
        wonCount: 0,
        top3Count: 0,
        participatedCount: 0,
      };

  const activityRows: RecentContestActivityItem[] = liveData
    ? liveData.recentReports.slice(0, 5).map((r) => {
        const resultTone: RecentContestActivityItem["resultTone"] =
          r.rank === 1 || r.rank === 3
            ? "amber"
            : r.rank === 2
              ? "slate"
              : "lavender";
        const resultLabel =
          r.rank === 1
            ? "1st Place"
            : r.rank === 2
              ? "2nd Place"
              : r.rank === 3
                ? "3rd Place"
                : "Participated";
        const trophyIcon =
          r.rank === 1 || r.rank === 3
            ? "/contests/icon-trophy-amber.svg"
            : r.rank === 2
              ? "/contests/icon-trophy-slate.svg"
              : undefined;
        return {
          id: r.contestId,
          contestTitle: r.title,
          iconSrc: "/contests/table-icon-code.svg",
          iconBg: "#E8EDFF",
          resultLabel,
          resultTone,
          trophyIcon,
          scorePercent: r.scorePercent,
          dateLabel: formatShortDate(r.attemptDateIso),
        };
      })
    : [];

  if (analyticsQuery.isError && !analyticsQuery.data) {
    return (
      <section aria-label="Analytics and Recent Activity">
        <ContestQueryErrorBanner
          title="Unable to load contest analytics and recent activity"
          description="Analytics charts and recent contest history could not be fetched."
          onRetry={() => void analyticsQuery.refetch()}
          isRetrying={analyticsQuery.isFetching}
        />
      </section>
    );
  }

  return (
    <section
      aria-label="Analytics and Recent Activity"
      className="grid grid-cols-1 gap-4 lg:grid-cols-12"
    >
      {/* Left: Contest Reports & Analytics */}
      <div className="flex flex-col gap-4 rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)] lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-[12px] bg-[#E8EDFF]">
              <img
                src="/contests/icon-analytics-header.svg"
                alt=""
                className="size-[18px]"
              />
            </div>
            <h2 className="text-[18px] font-semibold leading-[22px] tracking-[-0.0056em] text-[#0F172A]">
              Contest Reports &amp; Analytics
            </h2>
          </div>

          <div className="relative">
            <select
              aria-label="Analytics time range"
              value={rangeKey}
              onChange={(e) => setRangeKey(e.target.value)}
              className="h-[30px] appearance-none rounded-full border border-[#E2E8F0] bg-white pl-3 pr-8 text-[12px] font-medium text-[#0F172A] focus:border-[#3546CA] focus:outline-none"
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
        </div>

        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-12">
          {/* Contest Activity Line/Area Chart */}
          <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC]/50 p-4 sm:col-span-7">
            <div className="space-y-1">
              <p className="text-[13px] font-semibold leading-[18px] text-[#0F172A]">
                Contest Activity
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[22px] font-bold leading-[28px] tracking-[-0.0136em] text-[#0F172A]">
                  {currentRange.totalAttempted}
                </span>
                <span className="text-[13px] leading-[18px] text-[#475569]">
                  Contests Attempted
                </span>
                <span className="rounded-full bg-[#E6F7EF] px-2 py-0.5 text-[11px] font-semibold leading-[14px] text-[#11803A]">
                  {currentRange.growthBadge}
                </span>
              </div>
            </div>

            <ContestActivityChart data={currentRange} />
          </div>

          {/* Results Summary Donut Chart */}
          <div className="flex flex-col justify-between gap-3 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC]/50 p-4 sm:col-span-5">
            <p className="text-[13px] font-semibold leading-[18px] text-[#0F172A]">
              Results Summary
            </p>
            <ResultsDonutChart data={currentRange} />
          </div>
        </div>
      </div>

      {/* Right: Recent Contest Activity Table */}
      <div className="flex flex-col gap-3 rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)] lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-[12px] bg-[#E8EDFF]">
              <img
                src="/contests/icon-recent-activity.svg"
                alt=""
                className="size-[18px]"
              />
            </div>
            <h2 className="text-[18px] font-semibold leading-[22px] tracking-[-0.0056em] text-[#0F172A]">
              Recent Contest Activity
            </h2>
          </div>

          {onViewAllReports && (
            <button
              type="button"
              onClick={onViewAllReports}
              className="inline-flex items-center gap-1 text-[14px] font-semibold leading-[16px] text-[#3546CA] hover:underline"
            >
              <span>View All Reports</span>
              <img
                src="/contests/icon-arrow-purple.svg"
                alt=""
                className="size-[15px]"
              />
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[12px] font-semibold leading-[16px] text-[#475569]">
                <th className="py-2 pr-3 font-semibold">Contest</th>
                <th className="px-3 py-2 font-semibold">Your Result</th>
                <th className="px-2 py-2 font-semibold">Score</th>
                <th className="py-2 pl-2 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {activityRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-10 text-center text-[13px] text-[#64748B]"
                  >
                    No completed contest activity yet.
                  </td>
                </tr>
              ) : (
                activityRows.map((row) => (
                <tr key={row.id} className="h-[57px]">
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="flex size-6 shrink-0 items-center justify-center rounded-[10px]"
                        style={{ backgroundColor: row.iconBg }}
                      >
                        <img
                          src={row.iconSrc}
                          alt=""
                          className="size-[14px] object-contain"
                        />
                      </span>
                      <span className="text-[14px] font-semibold leading-[18px] text-[#0F172A]">
                        {row.contestTitle}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold leading-[14px]",
                        row.resultTone === "amber" && "bg-[#FFF7E6] text-[#B45309]",
                        row.resultTone === "slate" && "bg-[#F1F5F9] text-[#475569]",
                        row.resultTone === "lavender" && "bg-[#F3E8FF] text-[#6D28D9]",
                      )}
                    >
                      {row.trophyIcon && (
                        <img
                          src={row.trophyIcon}
                          alt=""
                          className="size-3 object-contain"
                        />
                      )}
                      {row.resultLabel}
                    </span>
                  </td>
                  <td className="px-2 py-3">
                    <span
                      className={cn(
                        "text-[13px] font-semibold leading-[18px]",
                        row.scorePercent >= 90 ? "text-[#11803A]" : "text-[#0F172A]",
                      )}
                    >
                      {row.scorePercent}%
                    </span>
                  </td>
                  <td className="py-3 pl-2 text-[13px] leading-[18px] text-[#475569] whitespace-nowrap">
                    {row.dateLabel}
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
