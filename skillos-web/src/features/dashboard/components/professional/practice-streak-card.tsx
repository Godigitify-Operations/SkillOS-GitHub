"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { StreakInfo } from "../../types/professional-dashboard";
import { cn } from "@/lib/utils";

interface Props {
  streak: StreakInfo;
}

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const LEVEL_CLASSES = [
  "bg-white/80 border border-black/[0.06]",
  "bg-[#9BE9A8] border border-black/[0.04]",
  "bg-[#40C463] border border-black/[0.04]",
  "bg-[#30A14E] border border-black/[0.04]",
  "bg-[#216E39] border border-black/[0.04]",
] as const;

type RangeKey = "1m" | "3m" | "6m" | "1y";

const RANGE_OPTIONS: { key: RangeKey; label: string; days: number; summaryLabel: string }[] = [
  { key: "1m", label: "1M", days: 30, summaryLabel: "in the past 30 days" },
  { key: "3m", label: "3M", days: 90, summaryLabel: "in the past 3 months" },
  { key: "6m", label: "6M", days: 180, summaryLabel: "in the past 6 months" },
  { key: "1y", label: "1Y", days: 365, summaryLabel: "in the past one year" },
];

function getUtcDateKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function getLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 5) return 3;
  return 4;
}

function formatTooltipDate(date: Date): string {
  return `${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}

interface DayCell {
  key: string;
  date: Date;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  inRange: boolean;
}

/**
 * GitHub / LeetCode-style Contribution Heatmap & Streak Board
 * Supports rolling range filters (1M, 3M, 6M, 1Y) and calendar year filtering.
 */
export function PracticeStreakCard({ streak }: Props) {
  const [selectedRange, setSelectedRange] = useState<RangeKey>("1y");
  const [selectedYear, setSelectedYear] = useState<"rolling" | number>("rolling");
  const [hoveredTip, setHoveredTip] = useState<{
    x: number;
    y: number;
    count: number;
    dateLabel: string;
    align: "left" | "center" | "right";
  } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const availableYears = useMemo(() => {
    const currentYear = new Date().getUTCFullYear();
    const years = new Set<number>([currentYear, currentYear - 1]);
    for (const key of Object.keys(streak.activityByDate ?? {})) {
      const yr = Number(key.slice(0, 4));
      if (!Number.isNaN(yr) && yr >= 2000 && yr <= currentYear) {
        years.add(yr);
      }
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [streak.activityByDate]);

  const { weeks, monthLabels, totalSubmissions, totalActiveDays, maxStreakDays, summaryLabel } =
    useMemo(() => {
      const activity = streak.activityByDate ?? {};
      const now = new Date();
      const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

      let rangeStart: Date;
      let rangeEnd: Date;
      let label: string;

      if (selectedYear === "rolling") {
        const range = RANGE_OPTIONS.find((r) => r.key === selectedRange) ?? RANGE_OPTIONS[3];
        rangeEnd = todayUtc;
        rangeStart = new Date(todayUtc);
        rangeStart.setUTCDate(todayUtc.getUTCDate() - (range.days - 1));
        label = range.summaryLabel;
      } else {
        rangeStart = new Date(Date.UTC(selectedYear, 0, 1));
        rangeEnd =
          selectedYear === todayUtc.getUTCFullYear()
            ? todayUtc
            : new Date(Date.UTC(selectedYear, 11, 31));
        label = `in ${selectedYear}`;
      }

      // Align grid start to Sunday (standard GitHub/LeetCode calendar grid)
      const gridStart = new Date(rangeStart);
      gridStart.setUTCDate(rangeStart.getUTCDate() - rangeStart.getUTCDay());

      const rangeStartTime = rangeStart.getTime();
      const rangeEndTime = rangeEnd.getTime();

      const builtWeeks: DayCell[][] = [];
      const labels: { label: string; colIndex: number }[] = [];

      const cursor = new Date(gridStart);
      let lastMonth = -1;
      let totalSubs = 0;
      let activeDays = 0;
      let maxStreak = 0;
      let runningStreak = 0;
      let col = 0;

      while (cursor.getTime() <= rangeEndTime || cursor.getUTCDay() !== 0) {
        const week: DayCell[] = [];
        for (let row = 0; row < 7; row++) {
          const cellDate = new Date(cursor);
          const time = cellDate.getTime();
          const inRange = time >= rangeStartTime && time <= rangeEndTime;
          const key = getUtcDateKey(cellDate);
          const count = inRange ? (activity[key] ?? 0) : 0;

          if (inRange) {
            totalSubs += count;
            if (count > 0) {
              activeDays += 1;
              runningStreak += 1;
              if (runningStreak > maxStreak) maxStreak = runningStreak;
            } else {
              runningStreak = 0;
            }
          }

          if (row === 0 && inRange) {
            const month = cellDate.getUTCMonth();
            if (month !== lastMonth) {
              labels.push({ label: MONTH_NAMES[month], colIndex: col });
              lastMonth = month;
            }
          }

          week.push({
            key,
            date: cellDate,
            count,
            level: getLevel(count),
            inRange,
          });

          cursor.setUTCDate(cursor.getUTCDate() + 1);
        }
        builtWeeks.push(week);
        col += 1;
        if (col > 55) break;
      }

      return {
        weeks: builtWeeks,
        monthLabels: labels,
        totalSubmissions: totalSubs,
        totalActiveDays: activeDays,
        maxStreakDays: maxStreak,
        summaryLabel: label,
      };
    }, [streak.activityByDate, selectedRange, selectedYear]);

  const weekCount = weeks.length;
  const minGridWidthClass = weekCount > 30 ? "min-w-[680px]" : weekCount > 15 ? "min-w-[420px]" : "min-w-[240px]";

  const handleRangeClick = (key: RangeKey) => {
    setSelectedYear("rolling");
    setSelectedRange(key);
  };

  const handleYearChange = (value: string) => {
    if (value === "rolling") {
      setSelectedYear("rolling");
    } else {
      setSelectedYear(Number(value));
    }
  };

  return (
    <div
      ref={cardRef}
      className="relative rounded-2xl border border-[#E1E4F8] bg-gradient-to-r from-[#EEF2FF] via-[#F9F6FF] to-[#FFF2E8] p-5 sm:p-[21px] shadow-xs"
    >
      {/* Header Row: Total submissions, filters & LeetCode-style streak stats */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="relative size-[22px] shrink-0">
            <Image
              src="/dashboard/streak-fire-icon.svg"
              alt="Streak Fire Icon"
              width={22}
              height={22}
              priority
              className="object-contain"
            />
          </div>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h2 className="text-[18px] font-bold text-[#0D1538] leading-tight">
              {totalSubmissions.toLocaleString()}
            </h2>
            <span className="text-xs sm:text-sm text-[#5E6789]">
              {totalSubmissions === 1 ? "submission" : "submissions"} {summaryLabel}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#5E6789]">
          {/* Range Pills */}
          <div
            role="group"
            aria-label="Streak range filter"
            className="inline-flex h-9 items-center gap-0.5 rounded-full border border-[#DEE3FA] bg-[#F4F6FD] p-1"
          >
            {RANGE_OPTIONS.map((opt) => {
              const isActive = selectedYear === "rolling" && selectedRange === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => handleRangeClick(opt.key)}
                  className={cn(
                    "h-7 rounded-full px-3 text-[11px] font-semibold transition-all cursor-pointer",
                    isActive
                      ? "bg-[#3749E8] text-white shadow-xs"
                      : "text-[#5E6789] hover:bg-white/80 hover:text-[#0D1538]",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Year Dropdown */}
          <Select
            value={selectedYear === "rolling" ? "rolling" : String(selectedYear)}
            onValueChange={(val) => {
              if (val) handleYearChange(val);
            }}
          >
            <SelectTrigger
              aria-label="Filter streak by year"
              className="h-9 min-w-[116px] rounded-full border border-[#DEE3FA] bg-white px-4 text-xs font-semibold text-[#0D1538] shadow-2xs hover:border-[#C7CFF6] hover:bg-[#F8F9FE] focus-visible:border-[#3749E8] focus-visible:ring-[#3749E8]/20"
            >
              <SelectValue placeholder="Past Year">
                {selectedYear === "rolling" ? "Past Year" : String(selectedYear)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent
              align="end"
              sideOffset={8}
              className="min-w-[140px] rounded-2xl border border-[#DEE3FA] bg-white p-1.5 shadow-lg"
            >
              <SelectItem
                value="rolling"
                className="rounded-full px-3.5 py-2 text-xs font-medium text-[#0D1538] cursor-pointer"
              >
                Past Year
              </SelectItem>
              {availableYears.map((yr) => (
                <SelectItem
                  key={yr}
                  value={String(yr)}
                  className="rounded-full px-3.5 py-2 text-xs font-medium text-[#0D1538] cursor-pointer"
                >
                  {yr}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="hidden sm:block h-4 w-px bg-[#E4E4E4]" />

          <div>
            Active days:{" "}
            <span className="font-semibold text-[#0D1538]">{totalActiveDays}</span>
          </div>
          <div>
            Max streak:{" "}
            <span className="font-semibold text-[#0D1538]">{maxStreakDays}</span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0E9] px-3 py-1 text-xs font-bold text-[#A93B19]">
            <span>{streak.currentStreakDays}</span>
            <span>{streak.currentStreakDays === 1 ? "Day" : "Days"} Streak</span>
          </div>
        </div>
      </div>

      {/* Contribution Heatmap Grid */}
      <div className="mt-5 overflow-x-auto pb-1">
        <div className={cn(minGridWidthClass)}>
          {/* Month Labels Row */}
          <div
            className="grid gap-[3px] pl-8 mb-1.5 text-[10px] font-medium text-[#5E6789]"
            style={{ gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))` }}
          >
            {weeks.map((_, colIdx) => {
              const found = monthLabels.find((m) => m.colIndex === colIdx);
              return (
                <div key={colIdx} className="relative h-3.5">
                  {found ? (
                    <span className="absolute left-0 top-0 whitespace-nowrap">
                      {found.label}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* Weekday Labels + 7 × N Heatmap Cells */}
          <div className="flex gap-2">
            {/* Weekday labels aligned to Mon / Wed / Fri rows */}
            <div className="grid w-6 shrink-0 grid-rows-7 gap-[3px] text-[10px] font-medium text-[#5E6789] select-none">
              <span className="leading-none" />
              <span className="flex items-center leading-none">Mon</span>
              <span className="leading-none" />
              <span className="flex items-center leading-none">Wed</span>
              <span className="leading-none" />
              <span className="flex items-center leading-none">Fri</span>
              <span className="leading-none" />
            </div>

            {/* Week Columns */}
            <div
              className="grid flex-1 gap-[3px]"
              style={{ gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))` }}
            >
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                  {week.map((day) => {
                    if (!day.inRange) {
                      return <div key={day.key} className="aspect-square w-full" />;
                    }
                    const dateLabel = formatTooltipDate(day.date);
                    const ariaText =
                      day.count === 0
                        ? `No submissions on ${dateLabel}`
                        : `${day.count} ${day.count === 1 ? "submission" : "submissions"} on ${dateLabel}`;
                    return (
                      <div
                        key={day.key}
                        aria-label={ariaText}
                        onMouseEnter={(e) => {
                          const card = cardRef.current;
                          if (!card) return;
                          const cRect = card.getBoundingClientRect();
                          const tRect = e.currentTarget.getBoundingClientRect();
                          const x = tRect.left - cRect.left + tRect.width / 2;
                          const align: "left" | "center" | "right" =
                            x < 130 ? "left" : x > cRect.width - 130 ? "right" : "center";
                          setHoveredTip({
                            x,
                            y: tRect.top - cRect.top,
                            count: day.count,
                            dateLabel,
                            align,
                          });
                        }}
                        onMouseLeave={() => setHoveredTip(null)}
                        className={cn(
                          "aspect-square w-full rounded-[2px] transition-transform hover:scale-125 hover:ring-1 hover:ring-[#3546CA]/60",
                          LEVEL_CLASSES[day.level],
                        )}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Legend: Less -> More */}
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] font-medium text-[#5E6789]">
        <span>Less</span>
        {LEVEL_CLASSES.map((cls, idx) => (
          <div key={idx} className={cn("size-[11px] rounded-[2px]", cls)} />
        ))}
        <span>More</span>
      </div>

      {/* Custom Floating Tooltip */}
      {hoveredTip && (
        <div
          role="tooltip"
          style={{
            left: hoveredTip.x,
            top: hoveredTip.y - 8,
          }}
          className={cn(
            "pointer-events-none absolute z-50 -translate-y-full whitespace-nowrap rounded-[4px] bg-[#0D1538] px-2.5 py-1.5 text-[11px] text-white shadow-lg",
            hoveredTip.align === "left"
              ? "-translate-x-3"
              : hoveredTip.align === "right"
                ? "-translate-x-[calc(100%-12px)]"
                : "-translate-x-1/2",
          )}
        >
          <span className="font-semibold">
            {hoveredTip.count === 0
              ? "No submissions"
              : `${hoveredTip.count} ${hoveredTip.count === 1 ? "submission" : "submissions"}`}
          </span>
          <span className="text-slate-300"> on {hoveredTip.dateLabel}</span>
          <span
            className={cn(
              "absolute top-full border-4 border-transparent border-t-[#0D1538]",
              hoveredTip.align === "left"
                ? "left-3 -translate-x-1/2"
                : hoveredTip.align === "right"
                  ? "right-3 translate-x-1/2"
                  : "left-1/2 -translate-x-1/2",
            )}
          />
        </div>
      )}
    </div>
  );
}
