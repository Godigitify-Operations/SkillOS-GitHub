"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar as CalendarIcon, CheckCircle2, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { useLearnerSearch } from "@/components/layout/learner-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { DotPill, type StatusTone } from "@/components/shared/status-pill";
import { ProgressBar } from "@/components/shared/progress-bar";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { COURSES_PATH, studentSubmissionPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { SubmissionAttention, SubmissionCourse, SubmissionItem, SubmissionKind } from "../data/types";
import { useLearnerSubmissionsQuery } from "../hooks/use-learner-submissions";
import { attentionCta, attentionTag, formatRange, startOfDay, startOfWeek } from "../utils/submission-format";
import { CourseBadge, KindIcon, courseBadgeLabel } from "./submission-parts";
import { SubmissionsBoard, SubmissionsByCourse, SubmissionsTimeline } from "./submission-views";
import { SubmissionsSkeleton } from "./submissions-skeleton";

type TypeFilter = "all" | SubmissionKind;
type ViewMode = "board" | "course" | "time";

const TYPE_OPTIONS: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "lab", label: "Labs" },
  { value: "assignment", label: "Assignments" },
];

const VIEW_OPTIONS: { value: ViewMode; label: string }[] = [
  { value: "board", label: "Board" },
  { value: "course", label: "By course" },
  { value: "time", label: "Timeline" },
];

const ATTENTION_TONE: Record<SubmissionAttention["tone"], StatusTone> = {
  red: "destructive",
  amber: "warning",
  purple: "accent",
};

function countBy(list: SubmissionItem[], status: SubmissionItem["status"]): number {
  return list.filter((i) => i.status === status).length;
}

interface CourseCardModel {
  key: string;
  badge: string;
  name: string;
  sub: string;
  color: string;
  pct: number;
}

function CourseSwitcher({
  cards,
  selected,
  onSelect,
  itemsFor,
}: {
  cards: CourseCardModel[];
  selected: string;
  onSelect: (key: string) => void;
  itemsFor: (key: string) => SubmissionItem[];
}) {
  return (
    <div
      role="group"
      aria-label="Course"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]"
    >
      {cards.map((card) => {
        const active = card.key === selected;
        const list = itemsFor(card.key);
        const over = countBy(list, "overdue");
        const todo = countBy(list, "todo");
        const returned = countBy(list, "returned");
        const awaiting = countBy(list, "awaiting");

        return (
          <button
            key={card.key}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(card.key)}
            className={cn(
              "flex cursor-pointer flex-col gap-2.5 rounded-xl border bg-card p-3.5 text-left text-foreground transition-all",
              active
                ? "border-primary/40 shadow-[0_6px_18px_rgba(54,77,210,.08)] ring-2 ring-primary/20"
                : "border-border hover:border-border/80 hover:shadow-xs",
            )}
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <CourseBadge label={card.badge} color={card.color} />
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-foreground">{card.name}</div>
                  <div className="truncate text-xs text-muted-foreground">{card.sub}</div>
                </div>
              </div>
              {active && (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <ProgressBar value={card.pct} color={card.color} label={`${card.name} progress`} />
              <span className="shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">
                {card.pct}%
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {over > 0 && <DotPill tone="destructive" label={`${over} overdue`} dot={false} />}
              {returned > 0 && <DotPill tone="warning" label={`${returned} revision`} dot={false} />}
              <DotPill tone="warning" label={`${todo} to do`} dot={false} />
              <DotPill tone="info" label={`${awaiting} awaiting`} dot={false} />
            </div>
          </button>
        );
      })}
    </div>
  );
}

function CourseBanner({ course }: { course: SubmissionCourse }) {
  const stats = [
    { value: `${course.labsPassed} / ${course.labsTotal}`, label: "Labs passed" },
    { value: `${course.assignmentsDone} / ${course.assignmentsTotal}`, label: "Assignments done" },
    {
      value: course.gradedAveragePct == null ? "—" : `${course.gradedAveragePct}%`,
      label: "Graded average",
      positive: true,
    },
  ];
  return (
    <Card className="rounded-xl py-3">
      <CardContent className="flex flex-wrap items-center justify-between gap-4 px-4">
        <div className="min-w-0 flex-[1_1_240px]">
          <div className="text-xs font-semibold text-muted-foreground">
            {course.code} · {course.instructor}
          </div>
          <div className="mt-0.5 truncate text-base font-bold text-foreground">{course.name}</div>
        </div>
        <dl className="m-0 flex flex-wrap gap-6 text-[13px] text-muted-foreground">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse">
              <dt className="text-[11px]">{s.label}</dt>
              <dd
                className={cn(
                  "m-0 text-sm font-extrabold tabular-nums",
                  s.positive ? "text-emerald-700" : "text-foreground",
                )}
              >
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
        <Button variant="outline" size="sm" nativeButton={false} render={<Link href={COURSES_PATH} />}>
          Open course
          <ArrowRight aria-hidden="true" />
        </Button>
      </CardContent>
    </Card>
  );
}

function AttentionCards({ items, now }: { items: SubmissionItem[]; now: Date }) {
  const single = items.length === 1;
  return (
    <section className="flex min-w-0 flex-col gap-2.5 lg:col-span-7">
      <div className="flex items-center justify-between gap-2">
        <h2 className="m-0 text-sm font-bold tracking-tight text-foreground">
          Needs your attention
        </h2>
        <Badge variant="secondary" className="h-5 px-2 text-[11px] font-medium tabular-nums">
          {items.length}
        </Badge>
      </div>

      {items.length === 0 ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>You&apos;re all caught up here.</span>
        </div>
      ) : (
        <div className={cn("grid grid-cols-1 gap-3", !single && "sm:grid-cols-2")}>
          {items.map((item) => (
            <Card key={item.id} className="rounded-xl py-3.5">
              <CardContent
                className={cn(
                  "flex h-full flex-col gap-2.5 px-4",
                  single && "sm:flex-row sm:items-center sm:justify-between sm:gap-4",
                )}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <DotPill
                      tone={ATTENTION_TONE[item.attention!.tone]}
                      label={attentionTag(item, now)}
                      dot={false}
                    />
                    <KindIcon kind={item.kind} size="sm" />
                  </div>
                  <div className="text-sm leading-snug font-bold text-foreground">
                    {item.code} · {item.title}
                  </div>
                  <p className="m-0 text-xs leading-relaxed text-muted-foreground">
                    {item.attention!.note}
                  </p>
                </div>
                <div className={single ? "shrink-0" : "mt-auto pt-0.5"}>
                  <Button
                    size={single ? "sm" : "default"}
                    className={single ? "w-full sm:w-auto" : "w-full"}
                    nativeButton={false}
                    render={<Link href={studentSubmissionPath(item.id)} />}
                  >
                    {attentionCta(item, now)}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function shiftDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function formatWeekHeading(monday: Date, sunday: Date, currentMonday: Date, now: Date): string {
  const diffWeeks = Math.round((monday.getTime() - currentMonday.getTime()) / WEEK_MS);
  const range = formatRange(monday, sunday);
  const yearSuffix = sunday.getFullYear() !== now.getFullYear() ? ` ${sunday.getFullYear()}` : "";
  if (diffWeeks === 0) return `This week · ${range}`;
  if (diffWeeks === -1) return `Last week · ${range}${yearSuffix}`;
  if (diffWeeks === 1) return `Next week · ${range}${yearSuffix}`;
  return `${range}${yearSuffix}`;
}

function WeekStrip({
  items,
  now,
  insights,
}: {
  items: SubmissionItem[];
  now: Date;
  insights: string[];
}) {
  const currentMonday = startOfWeek(now);
  const [selectedMonday, setSelectedMonday] = useState<Date>(() => currentMonday);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const monday = selectedMonday;
  const sunday = shiftDays(monday, 6);
  const today = startOfDay(now).getTime();
  const isCurrentWeek = monday.getTime() === currentMonday.getTime();

  const days = DOW.map((dow, i) => {
    const date = shiftDays(monday, i);
    const due = items.filter(
      (it) =>
        (it.status === "todo" || it.status === "overdue") &&
        it.dueAt &&
        startOfDay(new Date(it.dueAt)).getTime() === date.getTime(),
    );
    return {
      dow,
      date,
      count: due.length,
      overdue: due.some((it) => it.status === "overdue"),
      isToday: date.getTime() === today,
    };
  });

  return (
    <section className="flex min-w-0 flex-col gap-2.5 lg:col-span-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="m-0 truncate text-sm font-bold tracking-tight text-foreground">
          {formatWeekHeading(monday, sunday, currentMonday, now)}
        </h2>

        <div className="flex shrink-0 items-center gap-1">
          {!isCurrentWeek && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setSelectedMonday(currentMonday)}
            >
              This week
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            aria-label="Previous week"
            onClick={() => setSelectedMonday((prev) => shiftDays(prev, -7))}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon-xs"
                  aria-label="Select week"
                />
              }
            >
              <CalendarIcon aria-hidden="true" />
            </PopoverTrigger>
            <PopoverContent align="end" className="w-auto p-0">
              <Calendar
                mode="single"
                weekStartsOn={1}
                selected={monday}
                defaultMonth={monday}
                onSelect={(date) => {
                  if (!date) return;
                  setSelectedMonday(startOfWeek(date));
                  setCalendarOpen(false);
                }}
              />
            </PopoverContent>
          </Popover>
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            aria-label="Next week"
            onClick={() => setSelectedMonday((prev) => shiftDays(prev, 7))}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      </div>
      <Card className="rounded-xl py-3">
        <CardContent className="grid grid-cols-7 gap-1.5 px-3">
          {days.map((d) => (
            <div
              key={d.dow}
              className={cn(
                "flex flex-col items-center justify-between gap-1 rounded-lg px-1 py-2",
                d.isToday
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : d.overdue
                    ? "bg-rose-50"
                    : d.count
                      ? "bg-amber-50"
                      : "bg-muted/60",
              )}
              aria-label={`${d.dow} ${d.date.getDate()}${d.count ? `, ${d.count} due` : ""}${d.isToday ? ", today" : ""}`}
            >
              <span
                className={cn(
                  "text-[10px] font-semibold uppercase",
                  !d.isToday && "text-muted-foreground",
                )}
              >
                {d.dow}
              </span>
              <span
                className={cn(
                  "text-sm font-extrabold tabular-nums",
                  !d.isToday && "text-foreground",
                )}
              >
                {d.date.getDate()}
              </span>
              <span
                className={cn(
                  "min-h-3.5 text-[10px] font-bold tabular-nums",
                  !d.isToday && (d.overdue ? "text-rose-700" : "text-amber-700"),
                )}
              >
                {d.count ? `${d.count} due` : "—"}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      {insights.length > 0 && (
        <Card className="rounded-xl py-3 ring-violet-200">
          <CardHeader className="px-4 pb-1">
            <CardTitle className="flex items-center gap-2 text-[13px] font-bold text-violet-700">
              <Sparkles className="size-4" aria-hidden="true" />
              AI insights
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1.5 px-4">
            {insights.map((text) => (
              <p key={text} className="m-0 text-xs leading-5 text-foreground/80">
                {text}
              </p>
            ))}
          </CardContent>
        </Card>
      )}
    </section>
  );
}

export function SubmissionsPage() {
  const { data, isPending, isError, isFetching, refetch } = useLearnerSubmissionsQuery();
  const search = useLearnerSearch("Search by title or code…");
  const [type, setType] = useState<TypeFilter>("all");
  const [view, setView] = useState<ViewMode>("board");
  const [courseKey, setCourseKey] = useState("all");
  // One "now" for the page's lifetime, so every label on it agrees.
  const [now] = useState(() => new Date());

  const courses = useMemo(() => new Map((data?.courses ?? []).map((c) => [c.id, c])), [data?.courses]);

  const byType = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.items ?? []).filter(
      (i) => (type === "all" || i.kind === type) && (!q || `${i.title} ${i.code}`.toLowerCase().includes(q)),
    );
  }, [data?.items, search, type]);

  if (isPending) return <SubmissionsSkeleton />;

  if (isError || !data) {
    if (!isError) {
      return (
        <Card className="rounded-2xl">
          <CardContent className="py-8 text-center">
            <div className="text-base font-bold text-foreground">Submission data isn&apos;t available yet</div>
            <p className="mb-0 text-sm text-muted-foreground">Your labs and assignments will appear here when live submissions are connected.</p>
          </CardContent>
        </Card>
      );
    }
    return <QueryErrorState what="your submissions" onRetry={() => refetch()} isRetrying={isFetching} />;
  }

  const itemsFor = (key: string) => byType.filter((i) => key === "all" || i.courseId === key);
  const items = itemsFor(courseKey);
  const selectedCourse = courseKey === "all" ? null : (courses.get(courseKey) ?? null);
  const visibleCourses =
    courseKey === "all" ? courses : new Map(selectedCourse ? [[selectedCourse.id, selectedCourse]] : []);

  const overallPct = data.courses.length
    ? Math.round(data.courses.reduce((sum, c) => sum + c.progressPct, 0) / data.courses.length)
    : 0;
  const courseCountLabel = `${data.courses.length} ${data.courses.length === 1 ? "course" : "courses"}`;
  const cards: CourseCardModel[] = [
    {
      key: "all",
      badge: "ALL",
      name: "All courses",
      sub: `${data.termLabel} · ${courseCountLabel}`,
      color: "#0F172A",
      pct: overallPct,
    },
    ...data.courses.map((c) => ({
      key: c.id,
      badge: courseBadgeLabel(c.code),
      name: c.name,
      sub: `${c.code} · ${c.instructor}`,
      color: c.color,
      pct: c.progressPct,
    })),
  ];

  const attention = items.filter((i) => i.attention);

  return (
    <div className="flex flex-col gap-5 pb-10">
      <div className="flex flex-col gap-3 border-b border-border/60 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="m-0 text-2xl font-extrabold tracking-tight text-foreground sm:text-[28px]">
            Submissions
          </h1>
          <p className="mt-1 mb-0 text-sm text-muted-foreground">
            What to do next, and where you stand in every course.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            aria-label="Item type"
            variant="outline"
            size="default"
            className="bg-card"
            options={TYPE_OPTIONS}
            value={type}
            onChange={(value) => setType(value as TypeFilter)}
          />
          <SegmentedControl
            aria-label="View"
            variant="outline"
            size="default"
            className="bg-card"
            options={VIEW_OPTIONS}
            value={view}
            onChange={(value) => setView(value as ViewMode)}
          />
        </div>
      </div>

      <CourseSwitcher cards={cards} selected={courseKey} onSelect={setCourseKey} itemsFor={itemsFor} />

      {selectedCourse && <CourseBanner course={selectedCourse} />}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <AttentionCards items={attention} now={now} />
        <WeekStrip items={items} now={now} insights={data.insights} />
      </div>

      {items.length === 0 ? (
        <Card className="rounded-xl">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            {search.trim()
              ? `Nothing matches “${search.trim()}”.`
              : `No ${type === "all" ? "submissions" : `${type}s`} found for this selection.`}
          </CardContent>
        </Card>
      ) : view === "board" ? (
        <SubmissionsBoard items={items} courses={courses} now={now} />
      ) : view === "course" ? (
        <SubmissionsByCourse items={items} courses={visibleCourses} now={now} />
      ) : (
        <SubmissionsTimeline items={items} courses={courses} now={now} />
      )}
    </div>
  );
}
