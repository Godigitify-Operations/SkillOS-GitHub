"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  ChevronRight,
  Code2,
  SlidersHorizontal,
  Terminal,
  Trophy,
} from "lucide-react";
import { TodaysFocusCard } from "./todays-focus-card";
import { SkillRadarChart } from "@/components/shared/skill-radar-chart";
import {
  CODE_STUDIO_PROBLEM_SOLVING_PATH,
  COMPILER_PATH,
  STUDENT_CONTESTS_PATH,
  STUDENT_SETTINGS_PATH,
  STUDENT_SKILL_PASSPORT_PATH,
  STUDENT_SUBMISSIONS_PATH,
} from "@/lib/routes";
import type {
  LearnerContestAnalytics,
  LearnerContestCard,
} from "@/services/learner-contests-api";
import type {
  AICoachRecommendation,
  FocusTask,
  SkillProficiency,
  StreakInfo,
} from "../../types/professional-dashboard";
import { cn } from "@/lib/utils";

function getUtcDateKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

/* -------------------------------------------------------------------------- */
/*  Row 1 — Asymmetric 5 / 7 Bento: Readiness + KPIs + Weekly Line Chart      */
/* -------------------------------------------------------------------------- */

interface ReadinessAndActivityProps {
  tasks: FocusTask[];
  streak: StreakInfo;
  certificatesCount: number;
  analytics?: LearnerContestAnalytics;
}

const SHORTCUT_ITEMS = [
  {
    label: "Passport",
    description: "Verified profile",
    href: STUDENT_SKILL_PASSPORT_PATH,
    icon: Award,
  },
  {
    label: "Compiler",
    description: "Run code fast",
    href: COMPILER_PATH,
    icon: Terminal,
  },
  {
    label: "Settings",
    description: "Account and preferences",
    href: STUDENT_SETTINGS_PATH,
    icon: SlidersHorizontal,
  },
] as const;

export function ReadinessAndActivityBento({
  tasks,
  streak,
  certificatesCount,
  analytics,
}: ReadinessAndActivityProps) {
  // Monday = 0 ... Sunday = 6 (UTC)
  const todayWeekdayIdx = (new Date().getUTCDay() + 6) % 7;

  // Build W1..W12 weekly Submitted & Accepted series from real recentReports
  const weeklyData = useMemo(() => {
    const now = new Date();
    const todayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const submitted = Array(12).fill(0);
    const accepted = Array(12).fill(0);

    for (const report of analytics?.recentReports ?? []) {
      const dt = new Date(report.attemptDateIso);
      if (Number.isNaN(dt.getTime())) continue;
      const diffDays = Math.floor((todayUtc.getTime() - dt.getTime()) / 86400000);
      if (diffDays < 0 || diffDays >= 84) continue;
      const weekIdx = 11 - Math.floor(diffDays / 7);
      if (weekIdx >= 0 && weekIdx < 12) {
        submitted[weekIdx] += Math.max(1, report.problemsCount || 1);
        accepted[weekIdx] += report.solvedCount || (report.scorePercent >= 70 ? 1 : 0);
      }
    }

    const maxVal = Math.max(10, ...submitted, ...accepted);
    const roundedMax = Math.ceil(maxVal / 10) * 10;

    return { submitted, accepted, maxY: roundedMax };
  }, [analytics?.recentReports]);

  const chartW = 540;
  const chartH = 155;
  const padL = 28;
  const padR = 12;
  const padT = 12;
  const padB = 24;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const toPoints = (arr: number[]) =>
    arr.map((v, i) => {
      const x = padL + (i / (arr.length - 1)) * plotW;
      const y = padT + plotH - (v / weeklyData.maxY) * plotH;
      return { x, y, v };
    });

  const subPts = toPoints(weeklyData.submitted);
  const accPts = toPoints(weeklyData.accepted);
  const subLine = subPts.map((p) => `${p.x},${p.y}`).join(" ");
  const accLine = accPts.map((p) => `${p.x},${p.y}`).join(" ");
  const accArea = `${padL},${padT + plotH} ${accLine} ${padL + plotW},${padT + plotH}`;
  const subLast = subPts[subPts.length - 1];
  const accLast = accPts[accPts.length - 1];

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(weeklyData.maxY * t));

  return (
    <div className="flex flex-col gap-5">
      {/* Row 1 — Asymmetric 5 / 7: Quick Shortcuts + Stats Strip */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
        {/* Left (5 cols): Quick Shortcuts */}
        <div className="flex min-w-0 flex-col justify-center lg:col-span-5">
          <h2 className="mb-2 px-0.5 text-[15px] font-bold tracking-tight text-[#0F172A]">
            Quick shortcuts
          </h2>
          <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
            {SHORTCUT_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className="group flex items-center justify-between gap-3 px-1 py-2.5 transition-colors hover:bg-[#F8FAFC]/80"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <Icon className="size-[17px] shrink-0 text-[#475569] transition-colors group-hover:text-[#364DD2]" />
                    <div className="min-w-0">
                      <span className="block truncate text-[13.5px] font-semibold leading-tight text-[#0F172A] transition-colors group-hover:text-[#364DD2]">
                        {item.label}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-[#64748B]">
                        {item.description}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-[#94A3B8] transition-all group-hover:translate-x-0.5 group-hover:text-[#364DD2]" />
                </Link>
              );
            })}
          </div>
        </div>

        {/* Right (7 cols): Unified 3-column KPI Card */}
        <div className="relative grid grid-cols-1 divide-y divide-white/12 overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B1437] via-[#1B2E7A] to-[#3047C4] shadow-sm sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:col-span-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -bottom-16 h-48 w-64 rounded-full bg-orange-500/22 blur-[72px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -left-10 h-44 w-56 rounded-full bg-indigo-400/20 blur-[68px]"
          />
          {/* Current Streak */}
          <div className="relative z-10 flex flex-col justify-between p-5">
            <div>
              <span className="text-[13px] font-medium text-[#D6DFFF]">
                Current streak
              </span>
              <div className="mt-2.5 flex items-baseline gap-1.5">
                <span className="text-[32px] font-bold leading-none tracking-tight text-white tabular-nums">
                  {streak.currentStreakDays}
                </span>
                <span className="text-sm font-medium text-[#D6DFFF]/80">
                  {streak.currentStreakDays === 1 ? "day" : "days"}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-white/75">
                {streak.currentStreakDays === 0
                  ? "Solve one problem today to start your streak."
                  : `Best streak: ${streak.maxStreakDays ?? streak.currentStreakDays} days.`}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-7 gap-1.5 text-center">
              {streak.weeklyActivity.map((d, idx) => {
                const isToday = idx === todayWeekdayIdx;
                return (
                  <div
                    key={d.day}
                    className="flex flex-col items-center gap-2"
                    title={`${d.day}: ${d.completed ? "Active" : isToday ? "Today" : "No activity"}`}
                  >
                    <span
                      className={cn(
                        "text-[10.5px] font-medium",
                        isToday ? "text-white" : "text-white/55",
                      )}
                    >
                      {d.day[0]}
                    </span>
                    <span
                      className={cn(
                        "size-5 rounded-full border transition-colors",
                        d.completed
                          ? "border-white bg-white"
                          : isToday
                            ? "border-[1.5px] border-white bg-white/25"
                            : "border-white/30 bg-transparent",
                      )}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Days */}
          <div className="relative z-10 flex flex-col justify-between p-5">
            <div>
              <span className="text-[13px] font-medium text-[#D6DFFF]">
                Active days
              </span>
              <span className="mt-2.5 block text-[32px] font-bold leading-none tracking-tight text-white tabular-nums">
                {streak.totalActiveDays ?? 0}
              </span>
              <span className="mt-2 block text-xs text-white/75">
                In the past year
              </span>
            </div>

            <div className="mt-5 flex items-center gap-1 pb-2" aria-hidden="true">
              {Array.from({ length: 12 }).map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-[2px] flex-1 rounded-full",
                    (streak.totalActiveDays ?? 0) > i * 3
                      ? "bg-white"
                      : "bg-white/25",
                  )}
                />
              ))}
            </div>
          </div>

          {/* Submissions */}
          <div className="relative z-10 flex flex-col p-5">
            <div>
              <span className="text-[13px] font-medium text-[#D6DFFF]">
                Submissions
              </span>
              <span className="mt-2.5 block text-[32px] font-bold leading-none tracking-tight text-white tabular-nums">
                {streak.totalSubmissions ?? 0}
              </span>
              <span className="mt-2 block text-xs text-white/75 tabular-nums">
                <strong className="font-semibold text-white">
                  {certificatesCount}
                </strong>{" "}
                certificate{certificatesCount === 1 ? "" : "s"} earned
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2 — Balanced 6 / 6: Today's Focus + Submissions per Week Chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
        <div className="min-w-0 lg:col-span-6">
          <TodaysFocusCard tasks={tasks} />
        </div>

        {/* Submissions per week dual-line chart */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#0F172A]">Submissions per week</h2>
            <div className="flex items-center gap-4 text-[11.5px] text-[#64748B]">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#364DD2]" />
                Submitted
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#10B981]" />
                Accepted
              </span>
            </div>
          </div>

          <div className="my-auto w-full overflow-hidden pt-3">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="h-[155px] w-full"
              role="img"
              aria-label="Submissions per week line chart"
            >
              {/* Horizontal grid lines */}
              {yTicks.map((tick) => {
                const y = padT + plotH - (tick / weeklyData.maxY) * plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={padL + plotW}
                      y2={y}
                      stroke="#F1F5F9"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-[#94A3B8] text-[10px]"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* X-axis labels */}
              {[0, 2, 4, 6, 8, 10].map((idx) => {
                const x = padL + (idx / 11) * plotW;
                return (
                  <text
                    key={idx}
                    x={x}
                    y={chartH - 4}
                    textAnchor="middle"
                    className="fill-[#94A3B8] text-[10px]"
                  >
                    W{idx + 1}
                  </text>
                );
              })}

              {/* Accepted Area */}
              <polygon points={accArea} fill="rgba(16, 185, 129, 0.12)" />

              {/* Lines */}
              <polyline
                fill="none"
                stroke="#364DD2"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={subLine}
              />
              <polyline
                fill="none"
                stroke="#10B981"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={accLine}
              />

              {/* End dots */}
              {subLast && (
                <circle cx={subLast.x} cy={subLast.y} r="3.5" fill="#364DD2" />
              )}
              {accLast && (
                <circle cx={accLast.x} cy={accLast.y} r="3.5" fill="#10B981" />
              )}
            </svg>
          </div>

          <p className="mt-2 text-[11.5px] text-[#64748B]">
            {analytics?.growthPercent ? (
              <>
                <span className="font-semibold text-[#10B981]">
                  {analytics.growthPercent > 0 ? `+${analytics.growthPercent}%` : `${analytics.growthPercent}%`}
                </span>{" "}
                accepted solutions compared with the previous period
              </>
            ) : (
              "Weekly submission and acceptance trends from your recent activity"
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Row 2 Right (4 cols): Verdicts Donut Chart                                */
/* -------------------------------------------------------------------------- */

export function VerdictsDonutCard({
  analytics,
}: {
  analytics?: LearnerContestAnalytics;
}) {
  const { segments, total, acceptedPct } = useMemo(() => {
    let accepted = analytics?.totalSolvedCount ?? 0;
    let totalProb = analytics?.totalProblemsCount ?? 0;
    let wrong = 0;
    let partial = 0;

    for (const r of analytics?.recentReports ?? []) {
      const unsolved = Math.max(0, (r.problemsCount || 0) - (r.solvedCount || 0));
      if (r.scorePercent > 0 && r.scorePercent < 100 && unsolved > 0) {
        partial += unsolved;
      } else {
        wrong += unsolved;
      }
    }

    if (totalProb <= 0) {
      totalProb = accepted + wrong + partial;
    }

    const remaining = Math.max(0, totalProb - accepted - wrong - partial);
    const items = [
      { label: "Accepted", count: accepted, color: "#10B981" },
      { label: "Wrong answer", count: wrong, color: "#F87171" },
      { label: "Partial", count: partial, color: "#F59E0B" },
      { label: "Other", count: remaining, color: "#6366F1" },
    ];

    const sum = items.reduce((acc, s) => acc + s.count, 0);
    const pct = sum > 0 ? Math.round((accepted / sum) * 100) : 0;

    return { segments: items, total: sum, acceptedPct: pct };
  }, [analytics]);

  const radius = 38;
  const circumference = 2 * Math.PI * radius;

  // Build SVG dash offsets cleanly without mutating during map
  const arcs = useMemo(() => {
    let offset = 0;
    return segments
      .filter((s) => s.count > 0 && total > 0)
      .map((s) => {
        const len = (s.count / total) * circumference;
        const arc = { ...s, len, offset };
        offset += len;
        return arc;
      });
  }, [segments, total, circumference]);

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-[#DEE3FA] bg-white p-5 sm:p-6 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#0D1538]">Verdicts</h2>
          <p className="mt-0.5 text-[11.5px] text-[#5E6789]">
            Submission outcome breakdown
          </p>
        </div>
        <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#3546CA] tabular-nums">
          {total} total
        </span>
      </div>

      <div className="my-auto flex flex-col items-center gap-6 py-4 sm:flex-row">
        <div className="relative flex size-[152px] shrink-0 items-center justify-center">
          <svg className="size-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="#EEF2FF"
              strokeWidth="12"
            />
            {arcs.map((arc) => (
              <circle
                key={arc.label}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={arc.color}
                strokeWidth="12"
                strokeDasharray={`${arc.len} ${circumference}`}
                strokeDashoffset={-arc.offset}
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold leading-none text-[#0D1538] tabular-nums">
              {acceptedPct}%
            </span>
            <span className="mt-1 text-[11px] text-[#5E6789]">accepted</span>
          </div>
        </div>

        <div className="w-full flex-1 divide-y divide-[#E8EDFA]">
          {segments.map((s) => {
            const share = total > 0 ? Math.round((s.count / total) * 100) : 0;
            return (
              <div
                key={s.label}
                className="flex items-center justify-between py-2.5 text-xs first:pt-0 last:pb-0"
              >
                <span className="inline-flex items-center gap-2 font-medium text-[#0D1538]">
                  <span
                    className="size-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.label}
                </span>
                <div className="flex items-center gap-2.5 tabular-nums">
                  <span className="text-[11px] text-[#5E6789]">{share}%</span>
                  <span className="min-w-[20px] text-right font-bold text-[#0D1538]">
                    {s.count}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Summary Strip */}
      <div className="grid grid-cols-3 gap-2.5 pt-2 text-center">
        <div>
          <span className="block text-sm font-bold text-[#0D1538] tabular-nums">
            {analytics?.totalSolvedCount ?? 0}
          </span>
          <span className="text-[10.5px] text-[#5E6789]">Solved</span>
        </div>
        <div className="border-x border-[#E1E7FA]">
          <span className="block text-sm font-bold text-emerald-600 tabular-nums">
            {analytics?.overallAccuracyPercent ?? 0}%
          </span>
          <span className="text-[10.5px] text-[#5E6789]">Accuracy</span>
        </div>
        <div>
          <span className="block text-sm font-bold text-[#3546CA] tabular-nums">
            {(analytics?.totalXp ?? 0).toLocaleString()}
          </span>
          <span className="text-[10.5px] text-[#5E6789]">Total XP</span>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Row 3 — Balanced 3-Col Bento: Continue Learning + Skill Balance + Spot    */
/* -------------------------------------------------------------------------- */

export function ContinueSkillSpotlightRow({
  skills,
  analytics,
}: {
  skills: SkillProficiency[];
  analytics?: LearnerContestAnalytics;
}) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.15fr_1fr] items-stretch">
      {/* 1. Skill Balance Radar */}
      <div className="flex flex-col justify-between rounded-2xl border border-[#DEE3FA] bg-[#FFF7E6] p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#0D1538]">Skill balance</h2>
          <span className="text-xs text-[#5E6789]">vs. target</span>
        </div>

        <div className="my-auto flex flex-col items-center justify-center gap-6 py-2 sm:flex-row sm:gap-8">
          <SkillRadarChart skills={skills} size="expanded" showSpokes />

          <div className="w-full space-y-2 rounded-xl border border-[#F3E4C2] bg-white/80 p-4 shadow-2xs sm:w-auto sm:min-w-[180px]">
            {skills.map((s) => (
              <div key={s.skill} className="flex items-center justify-between gap-6 text-xs">
                <span className="font-semibold text-[#0D1538]">{s.skill}</span>
                <span className="font-bold text-[#3546CA] tabular-nums">{s.percentage}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 text-[11px] text-[#5E6789]">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#3546CA]" />
            You
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#CBD5E1]" />
            Interview-ready target
          </span>
        </div>
      </div>

      {/* 2. Verdicts Donut */}
      <div className="min-w-0">
        <VerdictsDonutCard analytics={analytics} />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Row 4 — Asymmetric 7 / 5 Bento: Recent Submissions + Next Contest         */
/* -------------------------------------------------------------------------- */

function getRelativeTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  const diffMin = Math.max(0, Math.floor((Date.now() - dt.getTime()) / 60000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return "Yesterday";
  return `${diffDays}d ago`;
}

function getCountdownParts(targetIso?: string) {
  if (!targetIso) return { d: "00", h: "00", m: "00", s: "00" };
  const diffMs = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const totalSec = Math.floor(diffMs / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return {
    d: String(d).padStart(2, "0"),
    h: String(h).padStart(2, "0"),
    m: String(m).padStart(2, "0"),
    s: String(s).padStart(2, "0"),
  };
}

export function RecentAndContestRow({
  analytics,
  contests,
}: {
  analytics?: LearnerContestAnalytics;
  contests: LearnerContestCard[];
}) {
  const reports = (analytics?.recentReports ?? []).slice(0, 4);
  const nextContest =
    contests.find((c) => c.phase === "live" || c.phase === "upcoming") ??
    contests[0];

  const [countdown, setCountdown] = useState(() =>
    getCountdownParts(nextContest?.startIso),
  );

  useEffect(() => {
    if (!nextContest?.startIso) return;
    const id = window.setInterval(() => {
      setCountdown(getCountdownParts(nextContest.startIso));
    }, 1000);
    return () => window.clearInterval(id);
  }, [nextContest?.startIso]);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
      {/* Left (7 cols): Recent Submissions / Attempts */}
      <div className="flex flex-col rounded-2xl border border-[#E1E7FA] bg-white p-5 shadow-xs lg:col-span-7">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#0D1538]">Recent submissions</h2>
          <Link
            href={STUDENT_SUBMISSIONS_PATH}
            className="text-xs font-semibold text-[#3546CA] hover:underline"
          >
            View all
          </Link>
        </div>

        <div className="mt-4 flex flex-1 flex-col divide-y divide-[#EEF2FF]">
          {reports.length === 0 ? (
            <div className="flex flex-1 min-h-[140px] flex-col items-center justify-center rounded-xl border border-dashed border-[#E1E7FA] bg-[#F7F9FF] text-center">
              <p className="text-xs font-semibold text-[#0D1538]">No submissions yet</p>
              <p className="mt-0.5 text-[11px] text-[#5E6789]">
                Your latest attempts and verdicts will appear here.
              </p>
            </div>
          ) : (
            reports.map((row) => {
              const isAccepted = row.scorePercent >= 70 || row.solvedCount >= row.problemsCount;
              const badgeCls = isAccepted
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : row.scorePercent > 0
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-rose-50 text-rose-700 border-rose-200";
              const badgeLabel = isAccepted
                ? "Accepted"
                : row.scorePercent > 0
                  ? `${Math.round(row.scorePercent)}% score`
                  : "Attempted";

              return (
                <div
                  key={`${row.contestId}-${row.attemptDateIso}`}
                  className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#3546CA]">
                      <Code2 className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[#0D1538]">
                        {row.title}
                      </p>
                      <p className="truncate text-[11px] text-[#5E6789]">
                        {row.category || "Contest"} · {row.difficulty || "Standard"} · {getRelativeTime(row.attemptDateIso)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                      badgeCls,
                    )}
                  >
                    {badgeLabel}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right (5 cols): Next Contest Countdown */}
      <div className="flex flex-col justify-between rounded-2xl border border-[#E1E7FA] bg-white p-5 shadow-xs lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#5E6789]">Next contest</span>
          <span className="flex size-8 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#3546CA]">
            <Trophy className="size-4" />
          </span>
        </div>

        {nextContest ? (
          <>
            <div className="mt-3">
              <h3 className="text-lg font-bold text-[#0D1538]">
                {nextContest.title}
              </h3>
              <p className="mt-1 text-xs text-[#5E6789] tabular-nums">
                {nextContest.problemsCount} problems · {nextContest.durationMinutes} min ·{" "}
                {nextContest.participantsCount.toLocaleString()} registered
              </p>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2.5">
              {[
                { val: countdown.d, lbl: "days" },
                { val: countdown.h, lbl: "hours" },
                { val: countdown.m, lbl: "mins" },
                { val: countdown.s, lbl: "secs" },
              ].map((box) => (
                <div
                  key={box.lbl}
                  className="flex flex-col items-center justify-center rounded-xl border border-[#E8EDFA] bg-[#F7F9FF] py-3"
                >
                  <span className="text-xl font-bold leading-none text-[#0D1538] tabular-nums">
                    {box.val}
                  </span>
                  <span className="mt-1 text-[10px] font-medium text-[#5E6789]">
                    {box.lbl}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-xs text-[#5E6789]">
                Your best rank:{" "}
                <span className="font-bold text-[#0D1538]">
                  {analytics?.bestRankLabel || "Unranked"}
                </span>
              </span>
              <Link
                href={STUDENT_CONTESTS_PATH}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#3546CA] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#2a39b0]"
              >
                {nextContest.phase === "live"
                  ? "Enter contest"
                  : nextContest.isJoined
                    ? "View contest"
                    : "Register"}
              </Link>
            </div>
          </>
        ) : (
          <div className="my-auto flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E1E7FA] bg-[#F7F9FF] py-10 text-center">
            <p className="text-xs font-semibold text-[#0D1538]">No upcoming contests</p>
            <p className="mt-0.5 text-[11px] text-[#5E6789]">
              New contests will show up here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
