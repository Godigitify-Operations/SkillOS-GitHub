"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Clock, Code2, FileText, Trophy } from "lucide-react";
import { studentSubmissionPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { SubmissionCourse, SubmissionItem, SubmissionStatus } from "../data/types";
import { formatShortDate, primaryAction, triesLabel } from "../utils/submission-format";

type WorkboardFilter = "all" | SubmissionStatus;

const STATUS_TABS: { value: WorkboardFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "overdue", label: "Overdue" },
  { value: "todo", label: "To do" },
  { value: "awaiting", label: "Awaiting Grade" },
  { value: "graded", label: "Graded" },
];

const INITIAL_VISIBLE = 6;

function KindCircle({
  kind,
  status,
}: {
  kind: SubmissionItem["kind"];
  status: SubmissionItem["status"];
}) {
  if (status === "graded") {
    return (
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#E6F7EF] text-[#16A34A]">
        <Code2 className="size-4" aria-hidden="true" />
      </span>
    );
  }
  if (status === "awaiting") {
    return (
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#E8EDFF] text-[#3546CA]">
        <Clock className="size-4" aria-hidden="true" />
      </span>
    );
  }
  if (kind === "lab") {
    return (
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#FFF7E6] text-[#F97316]">
        <Code2 className="size-4" aria-hidden="true" />
      </span>
    );
  }
  if (kind === "contest") {
    return (
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#E8EDFF] text-[#3546CA]">
        <Trophy className="size-4" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#E8EDFF] text-[#3546CA]">
      <FileText className="size-4" aria-hidden="true" />
    </span>
  );
}

function formatMetaLine(item: SubmissionItem, now: Date): { text: string; tone: string } {
  if (item.status === "graded") {
    const score =
      item.score !== null && item.score !== undefined
        ? `${item.score} / ${item.points}`
        : `Graded`;
    return { text: score, tone: "text-[#16A34A] font-semibold" };
  }
  if (item.status === "awaiting") {
    return {
      text: item.submittedAt ? `Submitted ${formatShortDate(item.submittedAt)}` : "Submitted",
      tone: "text-[#3546CA]",
    };
  }
  if (item.status === "overdue") {
    if (item.lateWindowClosesAt) {
      return {
        text: `Late window closes ${formatShortDate(item.lateWindowClosesAt)}`,
        tone: "text-[#1C1C1C]",
      };
    }
    return {
      text: item.dueAt ? `Missed · closed ${formatShortDate(item.dueAt)}` : "Overdue",
      tone: "text-[#EF4444]",
    };
  }
  if (item.dueAt) {
    const days = Math.ceil(
      (new Date(item.dueAt).getTime() - now.getTime()) / 86_400_000,
    );
    const prefix =
      days <= 0 ? "Due today" : days === 1 ? "Due tomorrow" : `Due in ${days} days`;
    return {
      text: `${prefix} · ${formatShortDate(item.dueAt)}`,
      tone: "text-[#1C1C1C]",
    };
  }
  return { text: "No due date", tone: "text-[#475569]" };
}

export function WorkboardSection({
  items,
  courses,
  now,
}: {
  items: SubmissionItem[];
  courses: Map<string, SubmissionCourse>;
  now: Date;
}) {
  const [statusFilter, setStatusFilter] = useState<WorkboardFilter>("all");
  const [expanded, setExpanded] = useState(false);

  const counts = useMemo(() => {
    const map: Record<WorkboardFilter, number> = {
      all: items.length,
      overdue: 0,
      todo: 0,
      awaiting: 0,
      graded: 0,
    };
    for (const item of items) {
      map[item.status] += 1;
    }
    return map;
  }, [items]);

  const filtered = useMemo(
    () =>
      statusFilter === "all"
        ? items
        : items.filter((item) => item.status === statusFilter),
    [items, statusFilter],
  );

  const visibleItems = expanded ? filtered : filtered.slice(0, INITIAL_VISIBLE);
  const remaining = Math.max(0, filtered.length - visibleItems.length);

  return (
    <section aria-label="Your Workboard" className="flex flex-col gap-3.5">
      {/* Header */}
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#3546CA] text-white shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/submissions/workboard-icon.svg"
            alt=""
            aria-hidden="true"
            className="size-3.5 brightness-0 invert"
          />
        </div>
        <h2 className="m-0 text-base font-semibold leading-6 tracking-[-0.0068em] text-[#0F172A] sm:text-[17px]">
          Your Workboard
        </h2>
      </div>

      {/* Pill Status Filter Bar */}
      <div
        role="group"
        aria-label="Workboard status filter"
        className="inline-flex w-full max-w-fit flex-wrap items-center gap-0.5 rounded-full border border-[#E2E8F0] bg-white p-1 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]"
      >
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setStatusFilter(tab.value);
                setExpanded(false);
              }}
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
                {counts[tab.value]}
              </span>
            </button>
          );
        })}
      </div>

      {/* 3-Column Task Card Grid */}
      {visibleItems.length === 0 ? (
        <div className="rounded-[20px] border border-[#E2E8F0] bg-white px-6 py-10 text-center text-sm text-[#475569] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">
          No items in this status right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => {
            const course = courses.get(item.courseId);
            const action = primaryAction(item, now);
            const meta = formatMetaLine(item, now);
            const href =
              item.kind === "contest"
                ? `${studentSubmissionPath(item.id)}?source=contest`
                : studentSubmissionPath(item.id);
            const detailLine =
              item.kind === "assignment"
                ? `${item.points} pts · ${item.status === "todo" || item.status === "overdue" ? "Not submitted" : "Submitted"}`
                : `${item.points} pts · ${triesLabel(item)}`;

            return (
              <article
                key={item.id}
                className="flex min-h-[172px] flex-col justify-between gap-3.5 rounded-2xl border border-[#E2E8F0] bg-white p-3.5 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)] transition-all hover:border-[#C7D2FE] hover:shadow-[0_8px_22px_-16px_rgba(53,70,202,0.28)]"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <KindCircle kind={item.kind} status={item.status} />
                    <span className="truncate text-[13px] font-semibold text-[#0F172A]">
                      {item.code}
                    </span>
                    {course?.code && (
                      <span className="shrink-0 text-[11.5px] font-medium text-[#475569]">
                        {course.code}
                      </span>
                    )}
                  </div>

                  <h3 className="m-0 line-clamp-2 text-[14.5px] font-semibold leading-5 text-[#0F172A]">
                    {item.title}
                  </h3>

                  <div className="flex items-center gap-1.5 text-xs">
                    <Clock className="size-3.5 shrink-0 text-[#475569]" aria-hidden="true" />
                    <span className={cn("truncate", meta.tone)}>{meta.text}</span>
                  </div>

                  <div className="text-xs text-[#475569]">{detailLine}</div>
                </div>

                <Link
                  href={href}
                  className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-[#E8EDFF] px-4 text-xs font-semibold text-[#364DD2] transition-colors hover:bg-[#364DD2] hover:text-white"
                >
                  {action.label}
                </Link>
              </article>
            );
          })}
        </div>
      )}

      {/* Show more / Show less */}
      {(remaining > 0 || (expanded && filtered.length > INITIAL_VISIBLE)) && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#E8EDFF] px-4 text-xs font-semibold text-[#364DD2] transition-colors hover:bg-[#D6DFFF]"
          >
            <span>{expanded ? "Show less" : `Show more (${remaining} remaining)`}</span>
            <ChevronDown
              className={cn("size-4 transition-transform", expanded && "rotate-180")}
              aria-hidden="true"
            />
          </button>
        </div>
      )}
    </section>
  );
}
