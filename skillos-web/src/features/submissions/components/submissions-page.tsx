"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { useLearnerSearch } from "@/components/layout/learner-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { DotPill, type StatusTone } from "@/components/shared/status-pill";
import { ProgressBar } from "@/components/shared/progress-bar";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { COURSES_PATH, studentSubmissionPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { SubmissionAttention, SubmissionCourse, SubmissionItem, SubmissionKind } from "../data/types";
import { useLearnerSubmissionsQuery } from "../hooks/use-learner-submissions";
import { attentionCta, attentionTag, formatRange, startOfDay, startOfWeek } from "../utils/submission-format";
import { CourseBadge, courseBadgeLabel } from "./submission-parts";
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
    <div role="group" aria-label="Course" className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-3">
      {cards.map((card) => {
        const active = card.key === selected;
        const list = itemsFor(card.key);
        const over = countBy(list, "overdue");
        return (
          <button
            key={card.key}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(card.key)}
            className={cn(
              "flex cursor-pointer flex-col gap-2.5 rounded-2xl bg-card p-4 text-left text-foreground ring-1 ring-foreground/10 transition-shadow",
              active ? "shadow-[0_6px_18px_rgba(54,77,210,.12)] ring-2" : "hover:shadow-sm",
            )}
            style={active ? ({ "--tw-ring-color": card.color } as React.CSSProperties) : undefined}
          >
            <div className="flex items-center gap-2.5">
              <CourseBadge label={card.badge} color={card.color} />
              <div className="min-w-0">
                <div className="truncate text-sm font-bold">{card.name}</div>
                <div className="text-xs text-muted-foreground">{card.sub}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ProgressBar value={card.pct} color={card.color} label={`${card.name} progress`} />
              <span className="text-xs font-semibold text-muted-foreground">{card.pct}%</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {over > 0 && <DotPill tone="destructive" label={`${over} overdue`} dot={false} />}
              <DotPill tone="warning" label={`${countBy(list, "todo")} to do`} dot={false} />
              <DotPill tone="info" label={`${countBy(list, "awaiting")} awaiting`} dot={false} />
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
    <Card className="rounded-2xl">
      <CardContent className="flex flex-wrap items-center gap-[18px]">
        <div className="min-w-0 flex-[1_1_320px]">
          <div className="text-xs font-semibold text-muted-foreground">
            {course.code} · {course.instructor}
          </div>
          <div className="mt-0.5 text-xl font-extrabold text-foreground">{course.name}</div>
        </div>
        <dl className="m-0 flex flex-wrap gap-[22px] text-[13px] text-muted-foreground">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse">
              <dt>{s.label}</dt>
              <dd className={cn("m-0 text-lg font-extrabold", s.positive ? "text-emerald-800" : "text-foreground")}>
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
        <Button variant="outline" size="lg" nativeButton={false} render={<Link href={COURSES_PATH} />}>
          Open course
          <ArrowRight aria-hidden="true" />
        </Button>
      </CardContent>
    </Card>
  );
}

function AttentionCards({ items, now }: { items: SubmissionItem[]; now: Date }) {
  return (
    <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-3">
      <h2 className="m-0 text-base font-bold text-foreground">Needs your attention</h2>
      {items.length === 0 ? (
        <div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">You&apos;re all caught up here.</div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
          {items.map((item) => (
            <Card key={item.id} className="rounded-2xl">
              <CardContent className="flex h-full flex-col gap-2">
                <DotPill
                  tone={ATTENTION_TONE[item.attention!.tone]}
                  label={attentionTag(item, now)}
                  dot={false}
                  className="self-start"
                />
                <div className="text-sm leading-5 font-bold text-foreground">
                  {item.code} · {item.title}
                </div>
                <div className="flex-1 text-xs leading-[18px] text-muted-foreground">{item.attention!.note}</div>
                <Button size="lg" nativeButton={false} render={<Link href={studentSubmissionPath(item.id)} />}>
                  {attentionCta(item, now)}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function WeekStrip({ items, now, insights }: { items: SubmissionItem[]; now: Date; insights: string[] }) {
  const monday = startOfWeek(now);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const today = startOfDay(now).getTime();

  const days = DOW.map((dow, i) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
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
    <section className="flex max-w-[420px] flex-[1_1_300px] flex-col gap-3">
      <h2 className="m-0 text-base font-bold text-foreground">This week · {formatRange(monday, sunday)}</h2>
      <Card className="rounded-2xl">
        <CardContent className="grid grid-cols-7 gap-1.5">
          {days.map((d) => (
            <div
              key={d.dow}
              className={cn(
                "flex flex-col items-center gap-1 rounded-[10px] py-2",
                d.isToday ? "bg-primary text-primary-foreground" : d.overdue ? "bg-rose-50" : d.count ? "bg-amber-50" : "bg-muted/60",
              )}
              aria-label={`${d.dow} ${d.date.getDate()}${d.count ? `, ${d.count} due` : ""}${d.isToday ? ", today" : ""}`}
            >
              <span className={cn("text-[10px] font-semibold", !d.isToday && "text-muted-foreground")}>{d.dow}</span>
              <span className={cn("text-[15px] font-extrabold", !d.isToday && "text-foreground")}>{d.date.getDate()}</span>
              <span
                className={cn("min-h-3.5 text-[10px] font-bold", !d.isToday && (d.overdue ? "text-rose-800" : "text-amber-800"))}
              >
                {d.count ? `${d.count} due` : ""}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>
      {insights.length > 0 && (
        <Card className="flex-1 rounded-2xl ring-violet-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[13px] font-bold text-violet-700">
              <Sparkles className="size-4" aria-hidden="true" />
              AI insights
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {insights.map((text) => (
              <p key={text} className="m-0 text-[13px] leading-5 text-foreground/80">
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
  const cards: CourseCardModel[] = [
    {
      key: "all",
      badge: "ALL",
      name: "All courses",
      sub: `${data.termLabel} · ${data.courses.length} courses`,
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
    <div className="flex flex-col gap-5 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 text-[28px] font-extrabold tracking-[-0.3px] text-foreground">Submissions</h1>
          <p className="mt-1.5 mb-0 text-sm text-muted-foreground">What to do next, and where you stand in every course.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <SegmentedControl
            aria-label="Item type"
            variant="outline"
            size="lg"
            className="bg-card"
            options={TYPE_OPTIONS}
            value={type}
            onChange={(value) => setType(value as TypeFilter)}
          />
          <SegmentedControl
            aria-label="View"
            variant="outline"
            size="lg"
            className="bg-card"
            options={VIEW_OPTIONS}
            value={view}
            onChange={(value) => setView(value as ViewMode)}
          />
        </div>
      </div>

      <CourseSwitcher cards={cards} selected={courseKey} onSelect={setCourseKey} itemsFor={itemsFor} />

      {selectedCourse && <CourseBanner course={selectedCourse} />}

      <div className="flex flex-wrap items-stretch gap-4">
        <AttentionCards items={attention} now={now} />
        <WeekStrip items={items} now={now} insights={data.insights} />
      </div>

      {items.length === 0 ? (
        <Card className="rounded-2xl">
          <CardContent className="py-4 text-center text-sm text-muted-foreground">
            {search.trim() ? `Nothing matches “${search.trim()}”.` : "Nothing here yet."}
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
