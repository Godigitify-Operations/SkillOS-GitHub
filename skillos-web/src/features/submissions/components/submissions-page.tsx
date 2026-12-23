"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, SlidersHorizontal } from "lucide-react";
import { useLearnerSearch } from "@/components/layout/learner-shell";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { COURSES_PATH, studentSubmissionPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { SubmissionCourse, SubmissionItem, SubmissionKind } from "../data/types";
import { useLearnerSubmissionsQuery } from "../hooks/use-learner-submissions";
import { formatShortDate, primaryAction, startOfDay, triesLabel } from "../utils/submission-format";
import { SubmissionsByCourse, SubmissionsTimeline } from "./submission-views";
import { SubmissionsSkeleton } from "./submissions-skeleton";

type TypeFilter = "all" | SubmissionKind;
type ViewMode = "board" | "course" | "time";
type BoardTab = "up_next" | "submitted" | "courses";

const TYPE_OPTIONS: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "lab", label: "Labs" },
  { value: "assignment", label: "Assignments" },
  { value: "contest", label: "Contests" },
];

function kindLabel(kind: SubmissionKind): string {
  if (kind === "lab") return "Lab";
  if (kind === "contest") return "Contest";
  return "Assignment";
}

function itemHref(item: SubmissionItem): string {
  return item.kind === "contest"
    ? `${studentSubmissionPath(item.id)}?source=contest`
    : studentSubmissionPath(item.id);
}

function buildHeadline(
  overdue: SubmissionItem[],
  todo: SubmissionItem[],
  awaiting: SubmissionItem[],
): { title: string; subtitle: string } {
  if (overdue.length > 0) {
    const first = overdue[0];
    return {
      title:
        overdue.length === 1
          ? "One deadline needs your attention."
          : `${overdue.length} deadlines need your attention.`,
      subtitle: first.dueAt
        ? `${first.title} was due on ${formatShortDate(first.dueAt)}.`
        : `${first.title} is overdue.`,
    };
  }
  if (todo.length > 0) {
    const first = todo[0];
    return {
      title:
        todo.length === 1
          ? "One item left to finish."
          : `You have ${todo.length} items to work on.`,
      subtitle: first.dueAt
        ? `${first.title} is due on ${formatShortDate(first.dueAt)}.`
        : `${first.title} is ready to start.`,
    };
  }
  if (awaiting.length > 0) {
    const first = awaiting[0];
    const submittedText = first.submittedAt
      ? ` was submitted on ${new Date(first.submittedAt).toLocaleDateString(undefined, { month: "long", day: "numeric" })} and is awaiting a grade.`
      : " is awaiting a grade.";
    return {
      title:
        awaiting.length === 1
          ? "You’re all caught up. One result is still to come."
          : `You’re all caught up. ${awaiting.length} results are still to come.`,
      subtitle: `${first.title}${submittedText}`,
    };
  }
  return {
    title: "You’re all caught up.",
    subtitle: "Everything is submitted and graded right now.",
  };
}

function SidebarCalendarCard({
  items,
  now,
}: {
  items: SubmissionItem[];
  now: Date;
}) {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(now);
  const [showAll, setShowAll] = useState(false);

  const deadlineDates = useMemo(() => {
    const map = new Map<number, { overdue: boolean; graded: boolean }>();
    for (const item of items) {
      if (!item.dueAt) continue;
      const ts = startOfDay(new Date(item.dueAt)).getTime();
      const prev = map.get(ts);
      map.set(ts, {
        overdue: Boolean(prev?.overdue || item.status === "overdue"),
        graded: Boolean(prev?.graded || item.status === "graded"),
      });
    }
    return map;
  }, [items]);

  const overdueDays = useMemo(
    () =>
      Array.from(deadlineDates.entries())
        .filter(([, m]) => m.overdue)
        .map(([ts]) => new Date(ts)),
    [deadlineDates],
  );
  const gradedDays = useMemo(
    () =>
      Array.from(deadlineDates.entries())
        .filter(([, m]) => !m.overdue && m.graded)
        .map(([ts]) => new Date(ts)),
    [deadlineDates],
  );
  const upcomingDays = useMemo(
    () =>
      Array.from(deadlineDates.entries())
        .filter(([, m]) => !m.overdue && !m.graded)
        .map(([ts]) => new Date(ts)),
    [deadlineDates],
  );

  const dueThisWeek = useMemo(() => {
    const todayTs = startOfDay(now).getTime();
    return items
      .filter((it) => {
        if (!it.dueAt) return false;
        if (it.status === "graded" || it.status === "awaiting") return false;
        const diffDays = (startOfDay(new Date(it.dueAt)).getTime() - todayTs) / 86_400_000;
        return diffDays <= 7;
      })
      .sort((a, b) => new Date(a.dueAt!).getTime() - new Date(b.dueAt!).getTime());
  }, [items, now]);

  const allWithDue = useMemo(
    () =>
      items
        .filter((it) => Boolean(it.dueAt))
        .sort((a, b) => new Date(b.dueAt!).getTime() - new Date(a.dueAt!).getTime()),
    [items],
  );

  const selectedDayItems = useMemo(() => {
    if (!selectedDate) return [];
    const target = startOfDay(selectedDate).getTime();
    return items.filter(
      (it) => it.dueAt && startOfDay(new Date(it.dueAt)).getTime() === target,
    );
  }, [items, selectedDate]);

  const displayedList = showAll
    ? allWithDue
    : selectedDayItems.length > 0
      ? selectedDayItems
      : dueThisWeek;

  const sectionHeading = showAll
    ? `All deadlines (${allWithDue.length})`
    : selectedDayItems.length > 0 && selectedDate
      ? selectedDate.toLocaleDateString(undefined, { month: "short", day: "numeric" })
      : dueThisWeek.length > 0
        ? "Due & overdue"
        : "Nothing due this week";

  return (
    <aside className="rounded-2xl border border-slate-200/80 bg-gradient-to-b from-[#F4F6FF] via-[#F8FAFC] to-white p-5 shadow-[0_8px_28px_-18px_rgba(53,70,202,0.18)]">
      <Calendar
        mode="single"
        weekStartsOn={1}
        selected={selectedDate}
        defaultMonth={now}
        onSelect={(d) => {
          setSelectedDate(d);
          setShowAll(false);
        }}
        modifiers={{
          overdue: overdueDays,
          graded: gradedDays,
          upcoming: upcomingDays,
        }}
        modifiersClassNames={{
          today: "[&_button]:rounded-full [&_button]:bg-[#EEF2FF] [&_button]:font-semibold [&_button]:text-[#3546CA]",
          selected:
            "[&_button]:rounded-full [&_button]:bg-[#3546CA] [&_button]:text-white [&_button]:shadow-xs [&_button]:hover:bg-[#2c3bb0] [&_button]:hover:text-white",
          overdue:
            "[&_button]:relative [&_button]:after:absolute [&_button]:after:bottom-0.5 [&_button]:after:left-1/2 [&_button]:after:size-1.5 [&_button]:after:-translate-x-1/2 [&_button]:after:rounded-full [&_button]:after:bg-orange-500",
          graded:
            "[&_button]:relative [&_button]:after:absolute [&_button]:after:bottom-0.5 [&_button]:after:left-1/2 [&_button]:after:size-1.5 [&_button]:after:-translate-x-1/2 [&_button]:after:rounded-full [&_button]:after:bg-[#16A34A]",
          upcoming:
            "[&_button]:relative [&_button]:after:absolute [&_button]:after:bottom-0.5 [&_button]:after:left-1/2 [&_button]:after:size-1.5 [&_button]:after:-translate-x-1/2 [&_button]:after:rounded-full [&_button]:after:bg-[#3546CA]",
        }}
        className="w-full max-w-none bg-transparent p-0 text-xs [--cell-size:2rem] [&_table]:w-full [&_tr]:mt-0.5 [&_tbody_tr]:h-8 [&_td]:!aspect-auto [&_td]:h-8 [&_td]:flex-1 [&_td]:p-0 [&_th]:flex-1 [&_th]:pb-1.5 [&_button]:mx-auto [&_button]:!aspect-auto [&_button]:h-8 [&_button]:w-8 [&_button]:p-0"
      />

      <div className="my-4 h-px w-full bg-slate-200/80" />

      {displayedList.length === 0 ? (
        <div>
          <div className="text-[13px] font-bold text-[#0F172A]">
            Nothing due this week
          </div>
          <p className="mt-1 mb-0 text-xs text-[#64748B]">
            New deadlines will show up here.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="text-[13px] font-bold text-[#0F172A]">
              {sectionHeading}
            </div>
            <span className="rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[10.5px] font-semibold text-[#3546CA] tabular-nums">
              {displayedList.length}
            </span>
          </div>
          <div className="max-h-[210px] space-y-2 overflow-y-auto pr-0.5">
            {displayedList.map((it) => {
              const isOverdue = it.status === "overdue";
              return (
                <Link
                  key={it.id}
                  href={itemHref(it)}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-lg border border-slate-200/70 bg-white px-3 py-2 text-xs shadow-2xs transition-all hover:shadow-xs",
                    isOverdue
                      ? "hover:border-orange-200 hover:bg-orange-50/35"
                      : "hover:border-[#3546CA]/30 hover:bg-[#EEF2FF]/35",
                  )}
                >
                  <span className="truncate font-semibold text-[#0F172A]">
                    {it.title}
                  </span>
                  {it.dueAt && (
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums",
                        isOverdue
                          ? "bg-orange-50 text-orange-700"
                          : "bg-[#EEF2FF] text-[#3546CA]",
                      )}
                    >
                      {formatShortDate(it.dueAt)}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setShowAll((prev) => !prev)}
        className="mt-4 inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-full border border-[#3546CA]/25 bg-white text-xs font-semibold text-[#3546CA] transition-colors hover:border-[#3546CA]/40 hover:bg-[#EEF2FF]"
      >
        {showAll ? "Show this week" : "View all deadlines"}
      </button>
    </aside>
  );
}

const PAGE_SIZE = 5;

function BoardPagination({
  page,
  totalItems,
  onPageChange,
}: {
  page: number;
  totalItems: number;
  onPageChange: (next: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  if (totalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * PAGE_SIZE + 1;
  const end = Math.min(totalItems, safePage * PAGE_SIZE);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
      <span className="text-xs text-[#64748B] tabular-nums">
        Showing <strong className="font-semibold text-[#0F172A]">{start}–{end}</strong> of{" "}
        <strong className="font-semibold text-[#0F172A]">{totalItems}</strong>
      </span>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="inline-flex h-8 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white px-3.5 text-xs font-medium text-[#0F172A] transition-colors hover:border-[#3546CA]/35 hover:bg-[#EEF2FF]/60 hover:text-[#3546CA] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Prev
        </button>

        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
          const active = p === safePage;
          return (
            <button
              key={p}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => onPageChange(p)}
              className={cn(
                "inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors",
                active
                  ? "bg-[#3546CA] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-[#475569] hover:border-[#3546CA]/35 hover:bg-[#EEF2FF]/60 hover:text-[#3546CA]",
              )}
            >
              {p}
            </button>
          );
        })}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="inline-flex h-8 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white px-3.5 text-xs font-medium text-[#0F172A] transition-colors hover:border-[#3546CA]/35 hover:bg-[#EEF2FF]/60 hover:text-[#3546CA] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function SubmissionsPage() {
  const { data, isPending, isError, isFetching, refetch } = useLearnerSubmissionsQuery();
  const search = useLearnerSearch("Search by title or code…");
  const [type, setType] = useState<TypeFilter>("all");
  const [view, setView] = useState<ViewMode>("board");
  const [courseKey, setCourseKey] = useState("all");
  const [boardTab, setBoardTab] = useState<BoardTab>("up_next");
  const [upNextPage, setUpNextPage] = useState(1);
  const [submittedPage, setSubmittedPage] = useState(1);
  const [coursesPage, setCoursesPage] = useState(1);
  const [now] = useState(() => new Date());

  const courses = useMemo(
    () => new Map((data?.courses ?? []).map((c) => [c.id, c])),
    [data?.courses],
  );

  const byType = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.items ?? []).filter(
      (i) =>
        (type === "all" || i.kind === type) &&
        (!q || `${i.title} ${i.code}`.toLowerCase().includes(q)),
    );
  }, [data?.items, search, type]);

  if (isPending) return <SubmissionsSkeleton />;

  if (isError || !data) {
    if (!isError) {
      return (
        <Card className="rounded-xl">
          <CardContent className="py-8 text-center">
            <div className="text-base font-bold text-foreground">
              Submission data isn&apos;t available yet
            </div>
            <p className="mb-0 text-sm text-muted-foreground">
              Your labs and assignments will appear here when live submissions are connected.
            </p>
          </CardContent>
        </Card>
      );
    }
    return (
      <QueryErrorState
        what="your submissions"
        onRetry={() => refetch()}
        isRetrying={isFetching}
      />
    );
  }

  const items = byType.filter((i) => courseKey === "all" || i.courseId === courseKey);
  const selectedCourse = courseKey === "all" ? null : (courses.get(courseKey) ?? null);
  const visibleCourses =
    courseKey === "all"
      ? courses
      : new Map(selectedCourse ? [[selectedCourse.id, selectedCourse]] : []);

  const overdueItems = items.filter((i) => i.status === "overdue");
  const todoItems = items.filter((i) => i.status === "todo");
  const awaitingItems = items.filter((i) => i.status === "awaiting");
  const gradedItems = items.filter((i) => i.status === "graded");
  const pendingCount = overdueItems.length + todoItems.length;

  const submittedWork = [...gradedItems, ...awaitingItems].sort((a, b) => {
    const ta = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
    const tb = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
    return tb - ta;
  });

  const upNextWork = [...overdueItems, ...todoItems].sort((a, b) => {
    const ta = a.dueAt ? new Date(a.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
    const tb = b.dueAt ? new Date(b.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
    return ta - tb;
  });

  const overallPct = items.length
    ? Math.round(((gradedItems.length + awaitingItems.length) / items.length) * 100)
    : 0;

  const gradedPcts = gradedItems
    .filter((i) => i.points > 0 && i.score !== null && i.score !== undefined)
    .map((i) => ((i.score ?? 0) * 100) / i.points);
  const gradedAvg = gradedPcts.length
    ? Math.round(gradedPcts.reduce((a, b) => a + b, 0) / gradedPcts.length)
    : null;

  const headline = buildHeadline(overdueItems, todoItems, awaitingItems);

  const courseList: SubmissionCourse[] = selectedCourse
    ? [selectedCourse]
    : data.courses;

  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 pb-12">
      {/* Top Bar: Title + Filters + Primary Action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="m-0 text-[28px] font-bold tracking-tight text-[#0F172A] sm:text-[32px]">
          Labs &amp; assignments
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                "inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border px-5 text-[13.5px] font-semibold shadow-2xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3546CA]/20",
                view !== "board" || courseKey !== "all"
                  ? "border-[#3546CA]/35 bg-[#EEF2FF] text-[#3546CA]"
                  : "border-slate-200 bg-white text-[#0F172A] hover:border-slate-300 hover:bg-slate-50",
              )}
            >
              <SlidersHorizontal className="size-3.5" aria-hidden="true" />
              <span>Filters</span>
              {(view !== "board" || courseKey !== "all") && (
                <span className="size-1.5 rounded-full bg-[#3546CA]" aria-hidden="true" />
              )}
              <ChevronDown className="size-3 opacity-70" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={8}
              className="w-60 rounded-xl border border-slate-200/90 bg-white p-2 shadow-[0_14px_38px_-12px_rgba(15,23,42,0.2)]"
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel className="px-2.5 pt-1 pb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Layout View
                </DropdownMenuLabel>
                <div className="space-y-0.5">
                  {([
                    { value: "board", label: "Overview" },
                    { value: "course", label: "By course" },
                    { value: "time", label: "Timeline" },
                  ] as const).map((opt) => {
                    const active = view === opt.value;
                    return (
                      <DropdownMenuItem
                        key={opt.value}
                        onClick={() => setView(opt.value)}
                        className={cn(
                          "flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-[12.5px] transition-colors",
                          active
                            ? "bg-[#EEF2FF] font-semibold text-[#3546CA] focus:bg-[#EEF2FF] focus:text-[#3546CA]"
                            : "font-medium text-slate-700 hover:bg-slate-50 focus:bg-slate-50",
                        )}
                      >
                        <span>{opt.label}</span>
                        {active && (
                          <Check className="size-3.5 text-[#3546CA]" strokeWidth={2.5} aria-hidden="true" />
                        )}
                      </DropdownMenuItem>
                    );
                  })}
                </div>
              </DropdownMenuGroup>

              {data.courses.length > 0 && (
                <>
                  <DropdownMenuSeparator className="my-2 bg-slate-100" />
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="px-2.5 pt-0.5 pb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                      Filter by Course
                    </DropdownMenuLabel>
                    <div className="space-y-0.5">
                      <DropdownMenuItem
                        onClick={() => setCourseKey("all")}
                        className={cn(
                          "flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-[12.5px] transition-colors",
                          courseKey === "all"
                            ? "bg-[#EEF2FF] font-semibold text-[#3546CA] focus:bg-[#EEF2FF] focus:text-[#3546CA]"
                            : "font-medium text-slate-700 hover:bg-slate-50 focus:bg-slate-50",
                        )}
                      >
                        <span>All courses</span>
                        {courseKey === "all" && (
                          <Check className="size-3.5 text-[#3546CA]" strokeWidth={2.5} aria-hidden="true" />
                        )}
                      </DropdownMenuItem>
                      {data.courses.map((c) => {
                        const active = courseKey === c.id;
                        return (
                          <DropdownMenuItem
                            key={c.id}
                            onClick={() => setCourseKey(c.id)}
                            className={cn(
                              "flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[12.5px] transition-colors",
                              active
                                ? "bg-[#EEF2FF] font-semibold text-[#3546CA] focus:bg-[#EEF2FF] focus:text-[#3546CA]"
                                : "font-medium text-slate-700 hover:bg-slate-50 focus:bg-slate-50",
                            )}
                          >
                            <span className="truncate">{c.name}</span>
                            {active && (
                              <Check className="size-3.5 shrink-0 text-[#3546CA]" strokeWidth={2.5} aria-hidden="true" />
                            )}
                          </DropdownMenuItem>
                        );
                      })}
                    </div>
                  </DropdownMenuGroup>
                </>
              )}

              {(view !== "board" || courseKey !== "all") && (
                <>
                  <DropdownMenuSeparator className="my-2 bg-slate-100" />
                  <DropdownMenuItem
                    onClick={() => {
                      setView("board");
                      setCourseKey("all");
                    }}
                    className="flex cursor-pointer items-center justify-center rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:bg-slate-100 focus:text-slate-900"
                  >
                    Reset filters
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <Link
            href={COURSES_PATH}
            className="inline-flex h-10 items-center justify-center rounded-full bg-[#3546CA] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#2c3bb0]"
          >
            New submission
          </Link>
        </div>
      </div>

      {/* Underline Tab Bar */}
      <div className="-mt-1 flex items-center gap-7 border-b border-slate-200">
        {TYPE_OPTIONS.map((opt) => {
          const active = type === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                setType(opt.value);
                setUpNextPage(1);
                setSubmittedPage(1);
                setCoursesPage(1);
                const nextItems = (data?.items ?? []).filter(
                  (i) =>
                    (opt.value === "all" || i.kind === opt.value) &&
                    (courseKey === "all" || i.courseId === courseKey),
                );
                const nextUpNext = nextItems.filter(
                  (i) => i.status === "overdue" || i.status === "todo",
                ).length;
                const nextSubmitted = nextItems.filter(
                  (i) => i.status === "graded" || i.status === "awaiting",
                ).length;
                if (nextSubmitted > 0 && (opt.value === "contest" || nextUpNext === 0)) {
                  setBoardTab("submitted");
                } else {
                  setBoardTab("up_next");
                }
              }}
              className={cn(
                "-mb-px cursor-pointer border-b-2 pb-3 text-[15px] transition-colors",
                active
                  ? "border-[#3546CA] font-semibold text-[#0F172A]"
                  : "border-transparent font-medium text-[#64748B] hover:text-[#0F172A]",
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Hero Status + Open KPIs */}
      <div className="flex flex-col gap-6 pt-2 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 flex-1">
          <h2 className="m-0 text-[32px] font-extrabold leading-[1.1] tracking-[-0.025em] text-[#0F172A] sm:text-[40px] lg:whitespace-nowrap">
            {headline.title}
          </h2>
          <p className="mt-3 mb-0 text-[14px] text-[#64748B]">
            {headline.subtitle}
          </p>
        </div>

        <div className="flex shrink-0 items-end gap-10 pb-0.5">
          <div className="flex flex-col">
            <span className="text-xs font-medium text-[#64748B]">To do</span>
            <span className="mt-1 text-[28px] font-bold leading-none text-[#0F172A] tabular-nums">
              {pendingCount}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-medium text-[#64748B]">Progress</span>
            <span className="mt-1 text-[28px] font-bold leading-none text-[#0F172A] tabular-nums">
              {overallPct}%
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-medium text-[#64748B]">Graded average</span>
            <span className="mt-1 text-[28px] font-bold leading-none text-[#0F172A] tabular-nums">
              {gradedAvg === null ? "—" : gradedAvg}
            </span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 items-start gap-8 pt-2 lg:grid-cols-12">
        {/* Left Main List (8 cols) */}
        <div className="flex flex-col gap-10 lg:col-span-8">
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-12 text-center text-sm text-[#64748B]">
              {search.trim()
                ? `Nothing matches “${search.trim()}”.`
                : `No ${type === "all" ? "submissions" : `${type}s`} found for this selection.`}
            </div>
          ) : view === "course" ? (
            <SubmissionsByCourse items={items} courses={visibleCourses} now={now} />
          ) : view === "time" ? (
            <SubmissionsTimeline items={items} courses={courses} now={now} />
          ) : (
            <div className="flex flex-col gap-5">
              {/* Board section tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Submissions boards"
                  className="inline-flex w-full max-w-fit flex-wrap items-center gap-0.5 rounded-full border border-[#E2E8F0] bg-white p-1 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]"
                >
                  {([
                    { value: "up_next", label: "Up next", count: upNextWork.length },
                    { value: "submitted", label: "Submitted work", count: submittedWork.length },
                    { value: "courses", label: "Your courses", count: courseList.length },
                  ] as const).map((tab) => {
                    const active = boardTab === tab.value;
                    return (
                      <button
                        key={tab.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setBoardTab(tab.value)}
                        className={cn(
                          "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs transition-all",
                          active
                            ? "bg-[#3546CA] font-semibold text-white shadow-xs"
                            : "font-medium text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]",
                        )}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={cn(
                            "text-[11.5px] tabular-nums",
                            active ? "text-white/80" : "text-[#94A3B8]",
                          )}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedCourse && (
                  <button
                    type="button"
                    onClick={() => setCourseKey("all")}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#3546CA]/25 bg-[#EEF2FF] px-3 text-xs font-semibold text-[#3546CA] transition-colors hover:border-[#3546CA]/40 hover:bg-[#E0E7FF]"
                  >
                    <span className="max-w-[200px] truncate">{selectedCourse.name}</span>
                    <span aria-hidden="true">×</span>
                  </button>
                )}
              </div>

              {/* Up next */}
              {boardTab === "up_next" && (() => {
                if (upNextWork.length === 0) {
                  return (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center text-sm text-[#64748B]">
                      Nothing pending in Up next right now.
                    </div>
                  );
                }
                const totalUpNextPages = Math.max(1, Math.ceil(upNextWork.length / PAGE_SIZE));
                const safeUpNextPage = Math.min(Math.max(1, upNextPage), totalUpNextPages);
                const visibleUpNext = upNextWork.slice(
                  (safeUpNextPage - 1) * PAGE_SIZE,
                  safeUpNextPage * PAGE_SIZE,
                );
                return (
                <section className="space-y-3">
                  <div className="flex items-center justify-between border-b-2 border-[#3546CA]/20 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="h-4 w-1 rounded-full bg-orange-500" aria-hidden="true" />
                      <h3 className="m-0 text-[15px] font-bold text-[#0F172A]">Up next</h3>
                    </div>
                    <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#3546CA]">
                      Soonest first
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {visibleUpNext.map((item) => {
                      const action = primaryAction(item, now);
                      const isOverdue = item.status === "overdue";
                      return (
                        <div
                          key={item.id}
                          className={cn(
                            "flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 transition-all",
                            isOverdue
                              ? "hover:border-orange-200 hover:shadow-[0_6px_18px_-12px_rgba(234,88,12,0.28)]"
                              : "hover:border-[#3546CA]/35 hover:shadow-[0_6px_18px_-12px_rgba(53,70,202,0.22)]",
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[14px] font-semibold text-[#0F172A]">
                              {item.title}
                            </div>
                            <div
                              className={cn(
                                "mt-1 flex items-center gap-1.5 text-xs font-medium",
                                isOverdue ? "text-orange-700" : "text-[#64748B]",
                              )}
                            >
                              <span
                                className={cn(
                                  "size-1.5 shrink-0 rounded-full",
                                  isOverdue ? "bg-orange-500" : "bg-[#3546CA]",
                                )}
                                aria-hidden="true"
                              />
                              <span>
                                {kindLabel(item.kind)}
                                {item.dueAt
                                  ? isOverdue
                                    ? ` · Overdue since ${formatShortDate(item.dueAt)}`
                                    : ` · Due ${formatShortDate(item.dueAt)}`
                                  : ""}
                              </span>
                            </div>
                          </div>
                          <Link
                            href={itemHref(item)}
                            className={cn(
                              "inline-flex h-9 shrink-0 items-center justify-center rounded-full border px-4 text-xs font-semibold transition-colors",
                              isOverdue
                                ? "border-orange-300 bg-white text-orange-700 hover:border-orange-500 hover:bg-orange-500 hover:text-white"
                                : "border-[#3546CA]/30 bg-white text-[#3546CA] hover:border-[#3546CA] hover:bg-[#3546CA] hover:text-white",
                            )}
                          >
                            {action.label}
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                  <BoardPagination
                    page={safeUpNextPage}
                    totalItems={upNextWork.length}
                    onPageChange={setUpNextPage}
                  />
                </section>
                );
              })()}

              {/* Submitted work */}
              {boardTab === "submitted" && (() => {
                if (submittedWork.length === 0) {
                  return (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center text-sm text-[#64748B]">
                      No submitted work yet.
                    </div>
                  );
                }
                const totalSubmittedPages = Math.max(1, Math.ceil(submittedWork.length / PAGE_SIZE));
                const safeSubmittedPage = Math.min(Math.max(1, submittedPage), totalSubmittedPages);
                const visibleSubmitted = submittedWork.slice(
                  (safeSubmittedPage - 1) * PAGE_SIZE,
                  safeSubmittedPage * PAGE_SIZE,
                );
                return (
                <section>
                  <div className="flex items-baseline justify-between border-b-2 border-[#0F172A] pb-2">
                    <h3 className="m-0 text-[15px] font-bold text-[#0F172A]">
                      Submitted work
                    </h3>
                    <span className="text-xs text-[#64748B]">Most recent first</span>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {visibleSubmitted.map((item) => {
                      const isAwaiting = item.status === "awaiting";
                      const pct =
                        !isAwaiting && item.points > 0 && item.score != null
                          ? Math.min(100, Math.max(0, Math.round((item.score / item.points) * 100)))
                          : 0;
                      const triesText = triesLabel(item);
                      const subLine = isAwaiting
                        ? `${item.submittedAt ? `Submitted ${formatShortDate(item.submittedAt)}, ` : ""}${triesText}`
                        : `${kindLabel(item.kind)}, ${triesText}`;

                      return (
                        <div
                          key={item.id}
                          className={cn(
                            "flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5",
                            isAwaiting && "-mx-3 rounded-md bg-[#FFF8E7] px-3",
                          )}
                        >
                          <div className="min-w-0 sm:w-[34%]">
                            <div className="truncate text-[14px] font-semibold text-[#0F172A]">
                              {item.title}
                            </div>
                            <div
                              className={cn(
                                "mt-0.5 truncate text-xs",
                                isAwaiting ? "text-[#9A6700]" : "text-[#64748B]",
                              )}
                            >
                              {subLine}
                            </div>
                          </div>

                          <div className="flex-1 sm:px-2">
                            {isAwaiting ? (
                              <span className="text-[13px] font-semibold text-[#9A6700]">
                                Awaiting grade
                              </span>
                            ) : (
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                                <div
                                  className="h-full rounded-full bg-[#3546CA] transition-all duration-300"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                            <div className="w-[74px] text-right text-[13px] tabular-nums">
                              {isAwaiting ? (
                                <span className="text-[#9A6700]">
                                  <strong className="font-bold">—</strong>{" "}
                                  <span className="text-xs">/ {item.points}</span>
                                </span>
                              ) : (
                                <span>
                                  <strong className="text-[15px] font-bold text-[#0F172A]">
                                    {item.score ?? 0}
                                  </strong>{" "}
                                  <span className="text-xs text-[#64748B]">
                                    / {item.points}
                                  </span>
                                </span>
                              )}
                            </div>

                            <Link
                              href={itemHref(item)}
                              className="inline-flex h-9 w-[86px] items-center justify-center rounded-md border border-slate-200 bg-white text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-50"
                            >
                              {isAwaiting ? "Open" : "Feedback"}
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <BoardPagination
                    page={safeSubmittedPage}
                    totalItems={submittedWork.length}
                    onPageChange={setSubmittedPage}
                  />
                </section>
                );
              })()}

              {/* Your courses */}
              {boardTab === "courses" && (() => {
                if (courseList.length === 0) {
                  return (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center text-sm text-[#64748B]">
                      No courses to show right now.
                    </div>
                  );
                }
                const totalCoursePages = Math.max(1, Math.ceil(courseList.length / PAGE_SIZE));
                const safeCoursesPage = Math.min(Math.max(1, coursesPage), totalCoursePages);
                const visibleCoursesPage = courseList.slice(
                  (safeCoursesPage - 1) * PAGE_SIZE,
                  safeCoursesPage * PAGE_SIZE,
                );
                return (
                <section>
                  <div className="flex items-baseline justify-between border-b-2 border-[#0F172A] pb-2">
                    <h3 className="m-0 text-[15px] font-bold text-[#0F172A]">
                      Your courses
                    </h3>
                    {selectedCourse && (
                      <button
                        type="button"
                        onClick={() => setCourseKey("all")}
                        className="cursor-pointer text-xs font-semibold text-[#3546CA] hover:underline"
                      >
                        Show all
                      </button>
                    )}
                  </div>

                  <div className="divide-y divide-slate-200">
                    {visibleCoursesPage.map((course) => {
                      const courseAwaiting = items.filter(
                        (i) => i.courseId === course.id && i.status === "awaiting",
                      ).length;
                      const detailParts = [
                        `${course.instructor} course`,
                        `${course.progressPct}% complete`,
                        courseAwaiting > 0 ? `${courseAwaiting} awaiting grade` : null,
                      ].filter(Boolean);

                      return (
                        <div
                          key={course.id}
                          className="flex flex-wrap items-center justify-between gap-4 py-4"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-[14px] font-semibold text-[#0F172A]">
                              {course.name}
                            </div>
                            <div className="mt-0.5 text-xs text-[#64748B]">
                              {detailParts.join(", ")}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              if (courseKey === course.id) {
                                setCourseKey("all");
                              } else {
                                setCourseKey(course.id);
                                setBoardTab("up_next");
                                setUpNextPage(1);
                              }
                            }}
                            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-full border border-[#3546CA]/30 bg-white px-4 text-xs font-semibold text-[#3546CA] transition-colors hover:border-[#3546CA] hover:bg-[#3546CA] hover:text-white"
                          >
                            {courseKey === course.id ? "All courses" : "View course"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <BoardPagination
                    page={safeCoursesPage}
                    totalItems={courseList.length}
                    onPageChange={setCoursesPage}
                  />
                </section>
                );
              })()}
            </div>
          )}
        </div>

        {/* Right Calendar Sidebar (4 cols) */}
        <div className="lg:col-span-4">
          <SidebarCalendarCard items={items} now={now} />
        </div>
      </div>
    </div>
  );
}
