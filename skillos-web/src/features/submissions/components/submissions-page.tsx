"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { useLearnerSearch } from "@/components/layout/learner-shell";
import { COURSES_PATH, studentSubmissionPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { SubmissionCourse, SubmissionItem, SubmissionKind } from "../data/types";
import { useLearnerSubmissionsQuery } from "../hooks/use-learner-submissions";
import {
  attentionCta,
  attentionTag,
  formatRange,
  startOfDay,
  startOfWeek,
} from "../utils/submission-format";
import { CourseBadge, Panel, PanelTitle, ProgressBar, courseBadgeLabel } from "./submission-parts";
import { SubmissionsBoard, SubmissionsByCourse, SubmissionsTimeline } from "./submission-views";
import { SubmissionsSkeleton } from "./submissions-skeleton";

type TypeFilter = "all" | SubmissionKind;
type ViewMode = "board" | "course" | "time";

const TYPE_OPTIONS: { key: TypeFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "lab", label: "Labs" },
  { key: "assignment", label: "Assignments" },
];

const VIEW_OPTIONS: { key: ViewMode; label: string }[] = [
  { key: "board", label: "Board" },
  { key: "course", label: "By course" },
  { key: "time", label: "Timeline" },
];

function ToggleGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  activeClass,
}: {
  label: string;
  options: { key: T; label: string }[];
  value: T;
  onChange: (key: T) => void;
  activeClass: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1">
      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <button
            key={opt.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.key)}
            className={cn(
              "h-9 cursor-pointer rounded-[9px] px-3 text-[13px] transition-colors",
              active ? cn("font-semibold text-white", activeClass) : "font-medium text-slate-600 hover:bg-slate-100",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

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
              "flex cursor-pointer flex-col gap-2.5 rounded-2xl bg-white p-4 text-left text-slate-900 transition-shadow",
              active ? "shadow-[0_6px_18px_rgba(54,77,210,.12)]" : "border border-slate-200 hover:shadow-sm",
            )}
            style={active ? { border: `2px solid ${card.color}` } : undefined}
          >
            <div className="flex items-center gap-2.5">
              <CourseBadge label={card.badge} color={card.color} />
              <div className="min-w-0">
                <div className="truncate text-sm font-bold">{card.name}</div>
                <div className="text-xs text-slate-500">{card.sub}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ProgressBar pct={card.pct} color={card.color} label={`${card.name} progress`} />
              <span className="text-xs font-semibold text-slate-700">{card.pct}%</span>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
              {over > 0 && (
                <span className="rounded-full bg-[#FEE2E2] px-2 py-[3px] text-[#991B1B]">{over} overdue</span>
              )}
              <span className="rounded-full bg-[#FFF7E6] px-2 py-[3px] text-[#92400E]">
                {countBy(list, "todo")} to do
              </span>
              <span className="rounded-full bg-[#E8EDFF] px-2 py-[3px] text-[#2838A6]">
                {countBy(list, "awaiting")} awaiting
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function CourseBanner({ course }: { course: SubmissionCourse }) {
  return (
    <Panel className="flex flex-wrap items-center gap-[18px] px-5 py-[18px]">
      <div className="min-w-0 flex-[1_1_320px]">
        <div className="text-xs font-semibold text-slate-500">
          {course.code} · {course.instructor}
        </div>
        <div className="mt-0.5 text-xl font-extrabold text-slate-900">{course.name}</div>
      </div>
      <div className="flex flex-wrap gap-[22px] text-[13px] text-slate-600">
        <div>
          <div className="text-lg font-extrabold text-slate-900">
            {course.labsPassed} / {course.labsTotal}
          </div>
          Labs passed
        </div>
        <div>
          <div className="text-lg font-extrabold text-slate-900">
            {course.assignmentsDone} / {course.assignmentsTotal}
          </div>
          Assignments done
        </div>
        <div>
          <div className="text-lg font-extrabold text-[#166534]">
            {course.gradedAveragePct == null ? "—" : `${course.gradedAveragePct}%`}
          </div>
          Graded average
        </div>
      </div>
      <Link
        href={COURSES_PATH}
        className="flex h-10 items-center gap-1.5 rounded-[10px] border border-[#DCE3F5] px-3.5 text-[13px] font-semibold text-portal-theme-blue hover:bg-[#F3F5FF]"
      >
        Open course
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </Panel>
  );
}

const ATTENTION_TAG: Record<"red" | "amber" | "purple", string> = {
  red: "bg-[#FEE2E2] text-[#991B1B]",
  amber: "bg-[#FFF7E6] text-[#92400E]",
  purple: "bg-[#F3E8FF] text-[#5B21B6]",
};

function AttentionCards({ items, now }: { items: SubmissionItem[]; now: Date }) {
  return (
    <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-3">
      <PanelTitle>Needs your attention</PanelTitle>
      {items.length === 0 ? (
        <div className="rounded-2xl bg-[#E6F7EF] p-4 text-sm text-[#14532D]">
          You&apos;re all caught up here.
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
          {items.map((item) => (
            <Panel key={item.id} as="div" className="flex flex-col gap-2 p-4">
              <span
                className={cn(
                  "self-start rounded-full px-2 py-[3px] text-[11px] font-bold",
                  ATTENTION_TAG[item.attention!.tone],
                )}
              >
                {attentionTag(item, now)}
              </span>
              <div className="text-sm leading-5 font-bold text-slate-900">
                {item.code} · {item.title}
              </div>
              <div className="flex-1 text-xs leading-[18px] text-slate-500">{item.attention!.note}</div>
              <Link
                href={studentSubmissionPath(item.id)}
                className="flex h-9 items-center justify-center rounded-[10px] bg-portal-theme-blue text-[13px] font-semibold text-white hover:bg-portal-theme-blue-hover"
              >
                {attentionCta(item, now)}
              </Link>
            </Panel>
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
      <PanelTitle>This week · {formatRange(monday, sunday)}</PanelTitle>
      <Panel as="div" className="grid grid-cols-7 gap-1.5 p-3.5">
        {days.map((d) => (
          <div
            key={d.dow}
            className={cn(
              "flex flex-col items-center gap-1 rounded-[10px] py-2",
              d.isToday ? "bg-portal-theme-blue text-white" : d.overdue ? "bg-[#FEE2E2]" : d.count ? "bg-[#FFF7E6]" : "bg-slate-50",
            )}
            aria-label={`${d.dow} ${d.date.getDate()}${d.count ? `, ${d.count} due` : ""}${d.isToday ? ", today" : ""}`}
          >
            <span className={cn("text-[10px] font-semibold", !d.isToday && "text-slate-500")}>{d.dow}</span>
            <span className={cn("text-[15px] font-extrabold", !d.isToday && "text-slate-900")}>
              {d.date.getDate()}
            </span>
            <span
              className={cn(
                "min-h-3.5 text-[10px] font-bold",
                !d.isToday && (d.overdue ? "text-[#991B1B]" : "text-[#92400E]"),
              )}
            >
              {d.count ? `${d.count} due` : ""}
            </span>
          </div>
        ))}
      </Panel>
      {insights.length > 0 && (
        <Panel as="div" className="flex flex-1 flex-col gap-2 border-[#E9D5FF] px-4 py-3.5">
          <div className="flex items-center gap-2 text-[13px] font-bold text-[#6D28D9]">
            <Sparkles className="size-4" aria-hidden="true" />
            AI insights
          </div>
          {insights.map((text) => (
            <p key={text} className="m-0 text-[13px] leading-5 text-slate-700">
              {text}
            </p>
          ))}
        </Panel>
      )}
    </section>
  );
}

export function SubmissionsPage() {
  const { data, isPending, isError, refetch } = useLearnerSubmissionsQuery();
  const search = useLearnerSearch("Search by title or code…");
  const [type, setType] = useState<TypeFilter>("all");
  const [view, setView] = useState<ViewMode>("board");
  const [courseKey, setCourseKey] = useState("all");
  // One "now" for the page's lifetime, so every label on it agrees.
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
    return (
      <Panel className="flex flex-col items-start gap-3 p-6">
        <PanelTitle>We couldn&apos;t load your submissions</PanelTitle>
        <button
          type="button"
          onClick={() => refetch()}
          className="h-9 cursor-pointer rounded-[10px] bg-portal-theme-blue px-4 text-[13px] font-semibold text-white"
        >
          Try again
        </button>
      </Panel>
    );
  }

  const itemsFor = (key: string) => byType.filter((i) => key === "all" || i.courseId === key);
  const items = itemsFor(courseKey);
  const selectedCourse = courseKey === "all" ? null : courses.get(courseKey) ?? null;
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
          <h1 className="m-0 text-[28px] font-extrabold tracking-[-0.3px] text-slate-900">Submissions</h1>
          <p className="mt-1.5 mb-0 text-sm text-slate-600">
            What to do next, and where you stand in every course.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <ToggleGroup label="Item type" options={TYPE_OPTIONS} value={type} onChange={setType} activeClass="bg-slate-900" />
          <ToggleGroup label="View" options={VIEW_OPTIONS} value={view} onChange={setView} activeClass="bg-portal-theme-blue" />
        </div>
      </div>

      <CourseSwitcher cards={cards} selected={courseKey} onSelect={setCourseKey} itemsFor={itemsFor} />

      {selectedCourse && <CourseBanner course={selectedCourse} />}

      <div className="flex flex-wrap items-stretch gap-4">
        <AttentionCards items={attention} now={now} />
        <WeekStrip items={items} now={now} insights={data.insights} />
      </div>

      {items.length === 0 ? (
        <Panel className="p-8 text-center text-sm text-slate-500">
          {search.trim() ? `Nothing matches “${search.trim()}”.` : "Nothing here yet."}
        </Panel>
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
