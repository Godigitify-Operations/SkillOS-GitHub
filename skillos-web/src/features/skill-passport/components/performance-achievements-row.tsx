"use client";

import { useId, useState } from "react";
import { Award, BarChart3, CheckCircle2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  SkillPassportAchievementDto,
  SkillPassportPerformanceDto,
} from "@/services/types/skill-passport-types";

interface PerformanceAchievementsRowProps {
  performance: SkillPassportPerformanceDto;
  achievements: SkillPassportAchievementDto[];
}

export function PerformanceAchievementsRow({
  performance,
  achievements,
}: PerformanceAchievementsRowProps) {
  const gradientId = useId();
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const trend = performance.trendPoints;
  const width = 440;
  const height = 165;
  const paddingLeft = 38;
  const paddingRight = 18;
  const paddingTop = 18;
  const paddingBottom = 28;
  const plotHeight = height - paddingTop - paddingBottom;
  const plotWidth = width - paddingLeft - paddingRight;

  const yTicks = [100, 75, 50, 25, 0];

  const points = trend.map((pt, idx) => {
    const x =
      trend.length > 1
        ? paddingLeft + (idx / (trend.length - 1)) * plotWidth
        : paddingLeft + plotWidth / 2;
    const clampedScore = Math.max(0, Math.min(100, pt.score));
    const y = paddingTop + (1 - clampedScore / 100) * plotHeight;
    return { x, y, ...pt };
  });

  const pathD = points.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[i - 1];
    const cp1x = prev.x + (pt.x - prev.x) / 2;
    const cp1y = prev.y;
    const cp2x = prev.x + (pt.x - prev.x) / 2;
    const cp2y = pt.y;
    return `${acc} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${pt.x} ${pt.y}`;
  }, "");

  const areaD =
    points.length > 0
      ? `${pathD} L ${points[points.length - 1].x} ${paddingTop + plotHeight} L ${points[0].x} ${paddingTop + plotHeight} Z`
      : "";

  const hoveredPoint = hoveredIdx !== null ? points[hoveredIdx] : null;
  const visibleAchievements = achievements.slice(0, 3);
  const growthPrefix = performance.monthlyGrowthPercent >= 0 ? "+" : "";

  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Recent Performance (Read-only, system-calculated) */}
        <section
          aria-label="Recent Performance"
          className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#16A34B] bg-[#E5F8EF] p-5 sm:p-6 dark:border-course-green-border dark:bg-course-green-grad-start"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-course-green-btn text-white shadow-2xs">
                <BarChart3 className="size-4.5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-brand-deep">
                  Recent Performance
                </h2>
                <p className="text-xs text-ink-secondary">
                  Calculated from your contest &amp; assessment submissions over time.
                </p>
              </div>
            </div>

            {points.length > 0 && (
              <span className="inline-flex shrink-0 items-center rounded-full bg-course-green-btn px-3 py-1 text-xs font-bold text-white shadow-2xs">
                {growthPrefix}
                {Math.round(performance.monthlyGrowthPercent)}% This Month
              </span>
            )}
          </div>

          {points.length > 0 ? (
            <div className="relative mt-4">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-[175px] w-full overflow-visible select-none"
                role="img"
                aria-label="Contest performance trend chart"
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--status-success)" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="var(--status-success)" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Y-axis Gridlines & Labels */}
                {yTicks.map((tick) => {
                  const y = paddingTop + (1 - tick / 100) * plotHeight;
                  return (
                    <g key={tick}>
                      <line
                        x1={paddingLeft}
                        y1={y}
                        x2={width - paddingRight}
                        y2={y}
                        className="stroke-course-green-border"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={paddingLeft - 6}
                        y={y + 3}
                        textAnchor="end"
                        className="fill-emerald-800 dark:fill-emerald-300 text-[9px] font-semibold"
                      >
                        {tick}%
                      </text>
                    </g>
                  );
                })}

                {/* Shaded Area + Smooth Curve */}
                {areaD && <path d={areaD} fill={`url(#${gradientId})`} />}
                {pathD && (
                  <path
                    d={pathD}
                    fill="none"
                    className="stroke-status-success"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                )}

                {/* Hover Vertical Crosshair */}
                {hoveredPoint && (
                  <line
                    x1={hoveredPoint.x}
                    y1={paddingTop}
                    x2={hoveredPoint.x}
                    y2={paddingTop + plotHeight}
                    className="stroke-course-green-btn"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                )}

                {/* X-axis Labels + Interactive Data Points */}
                {points.map((pt, idx) => {
                  const isHovered = hoveredIdx === idx;
                  return (
                    <g
                      key={pt.id}
                      tabIndex={0}
                      role="button"
                      aria-label={`${pt.label}: ${pt.score}%`}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onFocus={() => setHoveredIdx(idx)}
                      onBlur={() => setHoveredIdx((current) => (current === idx ? null : current))}
                      className="cursor-pointer focus:outline-hidden"
                    >
                      <rect
                        x={pt.x - 18}
                        y={paddingTop}
                        width="36"
                        height={plotHeight + 20}
                        fill="transparent"
                      />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? "8" : "5.5"}
                        className="fill-emerald-500"
                        fillOpacity={isHovered ? "0.32" : "0.2"}
                      />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? "4.2" : "3.2"}
                        className="fill-status-success stroke-white"
                        strokeWidth="1.5"
                      />
                      <text
                        x={pt.x}
                        y={height - 6}
                        textAnchor="middle"
                        className={
                          isHovered
                            ? "fill-brand-deep text-[9.5px] font-bold"
                            : "fill-emerald-800 dark:fill-emerald-300 text-[9px] font-semibold"
                        }
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}

                {/* Interactive Tooltip */}
                {hoveredPoint && (() => {
                  const tooltipText = `${hoveredPoint.label}: ${hoveredPoint.score}%`;
                  const tooltipWidth = Math.max(82, Math.round(tooltipText.length * 6 + 18));
                  const translateX = Math.min(width - tooltipWidth - 8, Math.max(paddingLeft, hoveredPoint.x - tooltipWidth / 2));
                  const translateY = Math.max(4, hoveredPoint.y - 36);
                  return (
                    <g transform={`translate(${translateX}, ${translateY})`}>
                      <rect
                        width={tooltipWidth}
                        height="26"
                        rx="6"
                        className="fill-brand-deep opacity-95"
                      />
                      <text
                        x={tooltipWidth / 2}
                        y="16.5"
                        textAnchor="middle"
                        className="fill-white text-[9.5px] font-bold"
                      >
                        {tooltipText}
                      </text>
                    </g>
                  );
                })()}
              </svg>
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-dashed border-course-green-border bg-card/70 p-5 text-center">
              <p className="text-xs font-semibold text-brand-deep">
                No contest or assessment scores recorded yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Your performance trend will be plotted automatically as you participate in coding contests and labs.
              </p>
            </div>
          )}
        </section>

        {/* Right: Achievements (Read-only, system-earned) */}
        <section
          aria-label="Achievements"
          className="relative flex flex-col overflow-hidden rounded-2xl border border-rose-200 bg-gradient-to-br from-course-peach-bg via-rose-50/70 to-orange-50/60 p-5 sm:p-6 shadow-xs"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-5 top-5 text-rose-500/45 text-xs select-none"
          >
            ✦
          </span>

          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rose-500 text-white shadow-2xs">
              <Award className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-brand-deep">Achievements</h2>
              <p className="text-xs text-ink-secondary">
                Key milestones earned automatically on SkillOS.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-1 items-stretch justify-between gap-5">
            {visibleAchievements.length > 0 ? (
              <div className="flex flex-1 min-w-0 flex-col justify-between gap-4">
                <ul className="divide-y divide-rose-200/70">
                  {visibleAchievements.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-2.5 py-2.5 first:pt-0 text-xs font-semibold text-foreground sm:text-sm"
                    >
                      <CheckCircle2 className="size-4 shrink-0 fill-rose-500 text-white" />
                      <span className="truncate">{item.title}</span>
                    </li>
                  ))}
                </ul>

                <div>
                  <button
                    type="button"
                    onClick={() => setAchievementsOpen(true)}
                    className="inline-flex items-center text-xs font-bold text-rose-600 transition-colors hover:text-rose-700 hover:underline cursor-pointer"
                  >
                    View All
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 rounded-xl border border-dashed border-rose-200 bg-card/70 p-4">
                <p className="text-xs font-semibold text-brand-deep">
                  No milestones unlocked yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Solve coding problems, complete contests, and climb your cohort leaderboard to earn achievements.
                </p>
              </div>
            )}

            {/* Rosette Ribbon Illustration */}
            <div className="hidden shrink-0 self-start items-center justify-center sm:flex" aria-hidden="true">
              <svg width="124" height="150" viewBox="0 0 88 106" fill="none">
                <path d="M31 58L22 100L34 92L42 102L45 60Z" className="fill-rose-600" />
                <path d="M57 58L66 100L54 92L46 102L43 60Z" className="fill-rose-500" />
                <circle cx="44" cy="38" r="28" className="fill-rose-500" />
                <circle cx="44" cy="38" r="22" className="fill-rose-300 opacity-50" />
                <circle cx="44" cy="38" r="18" className="fill-rose-50 stroke-rose-700" strokeWidth="2.5" />
                <path
                  d="M44 25L47.7 32.6L56 33.8L50 39.7L51.4 48L44 44.1L36.6 48L38 39.7L32 33.8L40.3 32.6L44 25Z"
                  className="fill-rose-500"
                />
              </svg>
            </div>
          </div>
        </section>
      </div>

      {/* Achievements Detail Dialog */}
      <Dialog open={achievementsOpen} onOpenChange={setAchievementsOpen}>
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-[560px] rounded-3xl p-6 sm:p-7">
          <DialogHeader>
            <DialogTitle>Achievements &amp; Milestones</DialogTitle>
            <DialogDescription>
              Verified milestones earned across problem solving, contests, and cohorts.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
            {achievements.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-3 rounded-xl border border-rose-200 bg-course-peach-bg p-3.5"
              >
                <CheckCircle2 className="mt-0.5 size-4.5 shrink-0 fill-rose-500 text-white" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-brand-deep">{item.title}</p>
                    <span className="shrink-0 rounded-full bg-card px-2 py-0.5 text-xs font-semibold text-rose-600">
                      {item.category}
                    </span>
                  </div>
                  {item.description && (
                    <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
