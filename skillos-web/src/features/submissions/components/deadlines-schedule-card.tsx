"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronDown, Code2, List, Search, Trophy } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { studentSubmissionPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { SubmissionCourse, SubmissionItem } from "../data/types";
import { startOfDay } from "../utils/submission-format";

type DateRangeFilter = "week" | "2weeks" | "month" | "all";

const RANGE_LABELS: Record<DateRangeFilter, string> = {
  week: "This Week",
  "2weeks": "Next 2 Weeks",
  month: "This Month",
  all: "All Deadlines",
};

interface DeadlinesScheduleCardProps {
  items: SubmissionItem[];
  courses: Map<string, SubmissionCourse>;
  now: Date;
}

function getDueBadge(item: SubmissionItem, now: Date): { label: string; className: string } {
  if (item.status === "graded") {
    return {
      label: "Graded",
      className: "bg-[#E6F7EF] text-[#16A34A] border border-[#16A34A]/20",
    };
  }
  if (item.status === "awaiting") {
    return {
      label: "Submitted",
      className: "bg-[#D6DFFF] text-[#3546CA] border border-[#3546CA]/20",
    };
  }
  if (!item.dueAt) {
    return {
      label: "No due date",
      className: "bg-slate-100 text-slate-600 border border-slate-200",
    };
  }
  const diffDays = Math.ceil(
    (startOfDay(new Date(item.dueAt)).getTime() - startOfDay(now).getTime()) / 86_400_000,
  );
  if (item.status === "overdue" || diffDays < 0) {
    return {
      label: "Overdue",
      className: "bg-red-50 text-[#EF4444] border border-[#EF4444]/25",
    };
  }
  if (diffDays === 0) {
    return {
      label: "Due today",
      className: "bg-[#FFF7E6] text-[#B45309] border border-[#FBBF24]/40",
    };
  }
  if (diffDays === 1) {
    return {
      label: "Due tomorrow",
      className: "bg-[#FFF7E6] text-[#B45309] border border-[#FBBF24]/40",
    };
  }
  return {
    label: `Due in ${diffDays} days`,
    className: "bg-[#EEF2FF] text-[#3546CA] border border-[#3546CA]/20",
  };
}

function formatDateHeading(date: Date): string {
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function DeadlinesScheduleCard({
  items,
  courses,
  now,
}: DeadlinesScheduleCardProps) {
  const [query, setQuery] = useState("");
  const [range, setRange] = useState<DateRangeFilter>("week");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);

  const itemsWithDue = useMemo(
    () => items.filter((item) => Boolean(item.dueAt)),
    [items],
  );

  const deadlineDates = useMemo(() => {
    const map = new Map<number, { overdue: boolean; graded: boolean }>();
    for (const item of itemsWithDue) {
      if (!item.dueAt) continue;
      const dayTs = startOfDay(new Date(item.dueAt)).getTime();
      const prev = map.get(dayTs);
      map.set(dayTs, {
        overdue: Boolean(prev?.overdue || item.status === "overdue"),
        graded: Boolean(prev?.graded || item.status === "graded"),
      });
    }
    return map;
  }, [itemsWithDue]);

  const overdueDays = useMemo(
    () =>
      Array.from(deadlineDates.entries())
        .filter(([, meta]) => meta.overdue)
        .map(([ts]) => new Date(ts)),
    [deadlineDates],
  );

  const gradedDays = useMemo(
    () =>
      Array.from(deadlineDates.entries())
        .filter(([, meta]) => !meta.overdue && meta.graded)
        .map(([ts]) => new Date(ts)),
    [deadlineDates],
  );

  const upcomingDays = useMemo(
    () =>
      Array.from(deadlineDates.entries())
        .filter(([, meta]) => !meta.overdue && !meta.graded)
        .map(([ts]) => new Date(ts)),
    [deadlineDates],
  );

  const visibleDeadlines = useMemo(() => {
    const q = query.trim().toLowerCase();
    const todayTs = startOfDay(now).getTime();

    return items
      .filter((item) => {
        if (q && !`${item.code} ${item.title}`.toLowerCase().includes(q)) {
          return false;
        }
        if (selectedDate) {
          if (!item.dueAt) return false;
          return (
            startOfDay(new Date(item.dueAt)).getTime() ===
            startOfDay(selectedDate).getTime()
          );
        }
        if (range === "all") return true;
        if (!item.dueAt) return false;
        const dueTs = startOfDay(new Date(item.dueAt)).getTime();
        const diffDays = (dueTs - todayTs) / 86_400_000;
        if (range === "week") return item.status === "overdue" || (diffDays >= -2 && diffDays <= 7);
        if (range === "2weeks") return item.status === "overdue" || (diffDays >= -2 && diffDays <= 14);
        if (range === "month") return item.status === "overdue" || (diffDays >= -2 && diffDays <= 30);
        return true;
      })
      .sort((a, b) => {
        if (!a.dueAt && !b.dueAt) return 0;
        if (!a.dueAt) return 1;
        if (!b.dueAt) return -1;
        return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
      });
  }, [items, query, range, selectedDate, now]);

  const listHeading = selectedDate
    ? formatDateHeading(selectedDate)
    : RANGE_LABELS[range];

  return (
    <section
      aria-label="Deadlines and Schedule"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)] sm:p-5"
    >
      {/* Header */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#3546CA] text-white shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/submissions/deadlines-icon.svg"
                alt=""
                aria-hidden="true"
                className="size-4 brightness-0 invert"
              />
            </div>
            <h2 className="m-0 text-base font-semibold tracking-tight text-[#0F172A] sm:text-[17px]">
              Deadlines &amp; Schedule
            </h2>
          </div>

          {selectedDate && (
            <button
              type="button"
              onClick={() => setSelectedDate(undefined)}
              className="cursor-pointer text-xs font-semibold text-[#3546CA] hover:underline"
            >
              Clear date
            </button>
          )}
        </div>

        {/* Search + Date Range Controls */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[#475569]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by lab or assignment..."
              aria-label="Search by lab or assignment"
              className="h-9 w-full rounded-full border border-[#E2E8F0] bg-[#F8FAFC] pr-4 pl-10 text-[13px] text-[#0F172A] placeholder:text-[#475569] focus:border-[#3546CA]/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3546CA]/15"
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-between gap-2.5 rounded-full border border-[#E2E8F0] bg-white px-4 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3546CA]/20 sm:min-w-[144px]">
              <span>{RANGE_LABELS[range]}</span>
              <ChevronDown className="size-4 text-[#475569]" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {(Object.keys(RANGE_LABELS) as DateRangeFilter[]).map((key) => (
                <DropdownMenuItem
                  key={key}
                  onClick={() => {
                    setRange(key);
                    setSelectedDate(undefined);
                  }}
                  className={cn(
                    "cursor-pointer text-[13px]",
                    range === key && !selectedDate && "font-semibold text-[#3546CA]",
                  )}
                >
                  {RANGE_LABELS[key]}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Split Panel: Left Calendar (5 cols) + Right Deadline List (7 cols) */}
      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        {/* Left Calendar Panel */}
        <div className="flex flex-col items-stretch justify-center rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 lg:col-span-5">
          <Calendar
            mode="single"
            weekStartsOn={1}
            selected={selectedDate}
            defaultMonth={now}
            onSelect={(date) => setSelectedDate(date)}
            modifiers={{
              overdue: overdueDays,
              graded: gradedDays,
              upcoming: upcomingDays,
            }}
            modifiersClassNames={{
              today: "[&_button]:rounded-full [&_button]:bg-[#E8EDFF] [&_button]:font-semibold [&_button]:text-[#3546CA]",
              selected: "[&_button]:rounded-full [&_button]:bg-[#3546CA] [&_button]:text-white [&_button]:hover:bg-[#3546CA] [&_button]:hover:text-white",
              overdue:
                "[&_button]:relative [&_button]:after:absolute [&_button]:after:bottom-0.5 [&_button]:after:left-1/2 [&_button]:after:size-1 [&_button]:after:-translate-x-1/2 [&_button]:after:rounded-full [&_button]:after:bg-[#EF4444]",
              graded:
                "[&_button]:relative [&_button]:after:absolute [&_button]:after:bottom-0.5 [&_button]:after:left-1/2 [&_button]:after:size-1 [&_button]:after:-translate-x-1/2 [&_button]:after:rounded-full [&_button]:after:bg-[#16A34A]",
              upcoming:
                "[&_button]:relative [&_button]:after:absolute [&_button]:after:bottom-0.5 [&_button]:after:left-1/2 [&_button]:after:size-1 [&_button]:after:-translate-x-1/2 [&_button]:after:rounded-full [&_button]:after:bg-[#3546CA]",
            }}
            className="w-full max-w-none bg-transparent p-0 text-xs [--cell-size:1.75rem] [&_table]:w-full [&_tr]:mt-0 [&_tbody_tr]:h-8 [&_td]:h-8 [&_td]:flex-1 [&_td]:!aspect-auto [&_td]:p-0 [&_td]:align-middle [&_th]:flex-1 [&_th]:pb-1 [&_button]:mx-auto [&_button]:!aspect-auto [&_button]:h-7 [&_button]:w-9 [&_button]:min-w-0 [&_button]:p-0 [&_button]:leading-none"
          />
        </div>

        {/* Right Deadline List */}
        <div className="flex min-h-[210px] flex-col lg:col-span-7">
          <div className="mb-3 flex items-center justify-between px-0.5">
            <span className="text-[14px] font-semibold text-[#0F172A]">
              {listHeading}
            </span>
            <span className="rounded-full bg-[#E8EDFF] px-2.5 py-0.5 text-[11px] font-semibold text-[#3546CA] tabular-nums">
              {visibleDeadlines.length} {visibleDeadlines.length === 1 ? "item" : "items"}
            </span>
          </div>

          {visibleDeadlines.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-indigo-100/80 bg-gradient-to-br from-[#F8FAFF] via-white to-[#FFF7ED]/50 px-6 py-10 text-center">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-[#E8EDFF] text-[#3546CA] shadow-xs">
                <CalendarDays className="size-5" aria-hidden="true" />
              </div>
              <div>
                <p className="m-0 text-sm font-semibold text-[#0F172A]">
                  No deadlines for this view
                </p>
                <p className="mt-1 mb-0 max-w-xs text-xs text-[#5E6789]">
                  Pick another date on the calendar or switch to all deadlines to see everything upcoming.
                </p>
              </div>
              {(range !== "all" || selectedDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setRange("all");
                    setSelectedDate(undefined);
                  }}
                  className="mt-1 inline-flex h-8 cursor-pointer items-center justify-center rounded-full bg-[#E8EDFF] px-4 text-xs font-semibold text-[#3546CA] transition-colors hover:bg-[#3546CA] hover:text-white"
                >
                  View all deadlines
                </button>
              )}
            </div>
          ) : (
            <div className="flex max-h-[270px] flex-col gap-3 overflow-y-auto pr-0.5">
              {visibleDeadlines.map((item) => {
                const course = courses.get(item.courseId);
                const badge = getDueBadge(item, now);
                const diffDays = item.dueAt
                  ? Math.ceil(
                      (startOfDay(new Date(item.dueAt)).getTime() - startOfDay(now).getTime()) /
                        86_400_000,
                    )
                  : 999;
                const isUrgent =
                  item.status === "overdue" ||
                  (item.status === "todo" && diffDays <= 2);
                const href =
                  item.kind === "contest"
                    ? `${studentSubmissionPath(item.id)}?source=contest`
                    : studentSubmissionPath(item.id);

                return (
                  <Link
                    key={item.id}
                    href={href}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition-all hover:shadow-xs",
                      isUrgent
                        ? "border-[#FBBF24]/35 bg-[#FFF7E6]"
                        : "border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#F1F5F9]",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-full text-white",
                          isUrgent ? "bg-[#F97316]" : "bg-[#3546CA]",
                        )}
                      >
                        {item.kind === "lab" ? (
                          <Code2 className="size-3.5" aria-hidden="true" />
                        ) : item.kind === "contest" ? (
                          <Trophy className="size-3.5" aria-hidden="true" />
                        ) : (
                          <List className="size-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold text-[#0F172A]">
                          {item.code ? `${item.code} · ` : ""}
                          {item.title}
                        </div>
                        <div className="mt-0.5 truncate text-[11.5px] text-[#475569]">
                          {course ? `${course.code} · ${course.name}` : item.module}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full px-3 py-1 text-[11px] font-semibold whitespace-nowrap",
                          isUrgent
                            ? "border-0 bg-[#F97316] text-white"
                            : badge.className,
                        )}
                      >
                        {badge.label}
                      </span>
                      <ChevronDown
                        className="size-4 -rotate-90 text-[#64748B]"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
