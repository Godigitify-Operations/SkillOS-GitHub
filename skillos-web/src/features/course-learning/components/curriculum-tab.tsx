"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Check, ChevronDown, Code2, Download, FileText } from "lucide-react";
import type { LessonDto, ModuleDto } from "@/services/courses-api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/shared/progress-bar";
import { DotPill, type StatusTone } from "@/components/shared/status-pill";
import type { SubmissionItem } from "@/features/submissions/data/types";
import { primaryAction } from "@/features/submissions/utils/submission-format";
import { studentSubmissionPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { CourseLearning, CourseResource, LessonState } from "../data/types";
import {
  itemsByModule,
  lessonState,
  moduleProgress,
  sortedLessons,
  workStatusPill,
} from "../utils/course-learning";
import { ResourceButton } from "./course-work-tabs";

const LESSON_BADGE: Record<LessonState, { tone: StatusTone; label: string; action: string }> = {
  watched: { tone: "positive", label: "Completed", action: "Rewatch" },
  "in-progress": { tone: "info", label: "In progress", action: "Resume" },
  "not-started": { tone: "neutral", label: "Not started", action: "Watch" },
};

function ChevronStack({ done }: { done?: boolean }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [count, setCount] = useState(2);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const h = el.clientHeight;
      if (h < 56) setCount(1);
      else if (h < 130) setCount(2);
      else setCount(3);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="relative mt-1 flex w-[28px] flex-1 flex-col items-center">
      <div className="flex h-full w-full flex-col -space-y-[6px]">
        {Array.from({ length: count }, (_, idx) => (
          <span
            key={idx}
            className={cn(
              "block w-full flex-1",
              done
                ? idx % 2 === 0
                  ? "bg-emerald-200/90"
                  : "bg-emerald-100/90"
                : idx % 2 === 0
                  ? "bg-[#cdd8f8]"
                  : "bg-[#e1e8fc]",
            )}
            style={{
              clipPath:
                "polygon(0 0, 50% 10px, 100% 0, 100% calc(100% - 10px), 50% 100%, 0 calc(100% - 10px))",
            }}
          />
        ))}
      </div>
    </div>
  );
}

function RoadmapBlock({
  icon: Icon,
  title,
  subtitle,
  primaryButton,
  done,
  isLast,
  children,
}: {
  icon: typeof BookOpen;
  title: string;
  subtitle: string;
  primaryButton?: React.ReactNode;
  done?: boolean;
  isLast?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-stretch gap-4">
      {/* Left vertical timeline rail (Option 3: Seamless Gradient Chevron Ribbon) */}
      <div className="hidden w-12 shrink-0 flex-col items-center sm:flex" aria-hidden="true">
        <span
          className={cn(
            "relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full text-white ring-4 ring-white shadow-sm",
            done ? "bg-emerald-600" : "bg-[#0F7A5F]",
          )}
        >
          {done ? (
            <Check className="size-5" strokeWidth={2.5} />
          ) : (
            <Icon className="size-5" strokeWidth={2} />
          )}
        </span>
        {!isLast && (
          <div className="relative flex w-9 flex-1 flex-col items-center overflow-hidden -mt-1 -mb-4">
            <div
              className="h-full w-full"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='44' viewBox='0 0 36 44'%3E%3Cpath d='M0 0 L18 11 L36 0 L36 40 L18 51 L0 40 Z' fill='${done ? "%23059669" : "%230F7A5F"}' fill-opacity='0.42'/%3E%3Cpath d='M0 -44 L18 -33 L36 -44 L36 -4 L18 7 L0 -4 Z' fill='${done ? "%23059669" : "%230F7A5F"}' fill-opacity='0.42'/%3E%3C/svg%3E")`,
                backgroundRepeat: "repeat-y",
                backgroundPosition: "center top",
                maskImage: "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.65) 75%, rgba(0,0,0,0.25) 100%)",
                WebkitMaskImage: "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.65) 75%, rgba(0,0,0,0.25) 100%)",
              }}
            />
          </div>
        )}
      </div>

      {/* Right card */}
      <div className="min-w-0 max-w-[680px] flex-1 overflow-hidden rounded-xl border border-[#D5ECE3] bg-[#F4FAF7]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E0F0E9] px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "text-[16px] font-semibold",
                  done ? "text-emerald-700" : "text-[#0A4A3A]",
                )}
              >
                {title}
              </span>
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full",
                  done ? "bg-emerald-50 text-emerald-600" : "bg-[#E6F4EF] text-[#0F7A5F]",
                )}
              >
                <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </span>
            </div>
            <div className="mt-0.5 text-[12.5px] font-medium text-slate-500">{subtitle}</div>
          </div>
          {primaryButton}
        </div>

        <ul className="m-0 list-none px-5 py-2.5">
          {children}
        </ul>
      </div>
    </div>
  );
}

function TimelineRow({
  title,
  badge,
  action,
}: {
  dotState: "done" | "active" | "idle";
  title: string;
  badge?: React.ReactNode;
  action: React.ReactNode;
}) {
  return (
    <li className="group flex flex-wrap items-center gap-3 rounded-lg px-1 py-2 transition-colors hover:bg-slate-50/80 sm:flex-nowrap">
      <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-slate-700 group-hover:text-slate-900">
        {title}
      </span>
      <div className="flex shrink-0 items-center gap-2">
        {badge}
        {action}
      </div>
    </li>
  );
}

function LessonRow({
  lesson,
  state,
  onPlay,
}: {
  lesson: LessonDto;
  state: LessonState;
  onPlay: (lesson: LessonDto) => void;
}) {
  const badge = LESSON_BADGE[state];
  const dotState = state === "watched" ? "done" : state === "in-progress" ? "active" : "idle";
  const resume = state === "in-progress";

  return (
    <TimelineRow
      dotState={dotState}
      title={`${lesson.lessonNumber} · ${lesson.title}`}
      badge={
        state !== "not-started" ? (
          <DotPill
            tone={badge.tone}
            label={badge.label}
            dot={false}
            className={cn(
              "font-semibold whitespace-nowrap",
              state === "in-progress" && "border-[#D5ECE3] bg-[#E6F4EF] text-[#0F7A5F]",
            )}
          />
        ) : undefined
      }
      action={
        <Button
          size="sm"
          variant={resume ? "default" : "ghost"}
          className={cn(
            "h-7.5 rounded-md px-2.5 text-[12px] font-semibold",
            resume
              ? "bg-[#0F7A5F] text-white hover:bg-[#0A4A3A]"
              : "text-slate-500 hover:bg-slate-100 hover:text-slate-900",
          )}
          onClick={() => onPlay(lesson)}
        >
          {badge.action}
        </Button>
      }
    />
  );
}

function ItemRow({ item }: { item: SubmissionItem }) {
  const badge = workStatusPill(item);
  const action = primaryAction(item);
  const dotState = item.status === "graded" ? "done" : item.status === "awaiting" ? "active" : "idle";
  const showBadge = badge.label !== "No due date";
  const highlightAction = item.status === "todo" && badge.label.toLowerCase().includes("missed");

  return (
    <TimelineRow
      dotState={dotState}
      title={item.title}
      badge={
        showBadge ? (
          <DotPill tone={badge.tone} label={badge.label} dot={false} className="font-semibold whitespace-nowrap" />
        ) : undefined
      }
      action={
        <Button
          size="sm"
          nativeButton={false}
          variant={highlightAction ? "default" : "ghost"}
          className={cn(
            "h-7.5 rounded-md px-2.5 text-[12px] font-semibold",
            highlightAction
              ? "bg-[#0F7A5F] text-white hover:bg-[#0A4A3A]"
              : "text-slate-500 hover:bg-slate-100 hover:text-slate-900",
          )}
          render={<Link href={studentSubmissionPath(item.id)} />}
        >
          {action.label}
        </Button>
      }
    />
  );
}

function ResourceRow({ resource }: { resource: CourseResource }) {
  return (
    <TimelineRow
      dotState="idle"
      title={resource.title}
      action={<ResourceButton resource={resource} />}
    />
  );
}

export function CurriculumTab({
  modules,
  learning,
  onPlay,
}: {
  modules: ModuleDto[];
  learning?: CourseLearning;
  onPlay?: (lesson: LessonDto) => void;
}) {
  const byModule = useMemo(
    () => (learning ? itemsByModule(learning.items) : new Map<number, SubmissionItem[]>()),
    [learning],
  );
  const activeId = useMemo(
    () =>
      (learning
        ? modules.find((m) => moduleProgress(m, learning).state === "active")?.id
        : undefined) ?? modules[0]?.id,
    [modules, learning],
  );
  const [open, setOpen] = useState<string[]>(activeId ? [activeId] : []);
  const allOpen = modules.length > 0 && open.length === modules.length;

  const toggleModule = (id: string) => {
    setOpen((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  if (modules.length === 0) {
    return (
      <Card className="rounded-lg p-6 text-sm text-slate-600">
        Your instructor hasn&apos;t published the curriculum for this course yet.
      </Card>
    );
  }

  const totalLessons = modules.reduce((sum, m) => sum + m.lessons.length, 0);

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="m-0 text-[22px] font-bold tracking-tight text-slate-900">Course content</h2>
          <p className="mt-1 mb-0 text-[13px] text-slate-500">
            {modules.length} {modules.length === 1 ? "section" : "sections"} · {totalLessons}{" "}
            {totalLessons === 1 ? "lecture" : "lectures"}
          </p>
        </div>
        <button
          type="button"
          className="cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold text-[#0F7A5F] transition-colors hover:text-[#0A4A3A]"
          onClick={() => setOpen(allOpen ? [] : modules.map((m) => m.id))}
        >
          {allOpen ? "Collapse all sections" : "Expand all sections"}
        </button>
      </div>

      <div className="flex flex-col gap-3.5">
        {modules.map((module, index) => {
          const number = index + 1;
          const isOpen = open.includes(module.id);
          const progress = learning ? moduleProgress(module, learning) : null;
          const isDone = progress?.state === "done";
          const lessons = sortedLessons(module);
          const firstUnwatched =
            learning
              ? (lessons.find((l) => lessonState(learning, l.id) !== "watched") ?? lessons[0])
              : undefined;
          const items = byModule.get(number) ?? [];
          const labs = items.filter((i) => i.kind === "lab");
          const assignments = items.filter((i) => i.kind === "assignment");
          const resources = learning?.resources.filter((r) => r.moduleNumber === number) ?? [];

          const metaParts = [
            module.lessonCountSummary ?? `${module.lessons.length} ${module.lessons.length === 1 ? "lesson" : "lessons"}`,
            labs.length > 0 ? `${labs.length} ${labs.length === 1 ? "lab" : "labs"}` : null,
            assignments.length > 0 ? `${assignments.length} ${assignments.length === 1 ? "assignment" : "assignments"}` : null,
            resources.length > 0 ? `${resources.length} ${resources.length === 1 ? "resource" : "resources"}` : null,
          ].filter(Boolean);

          const hasLabs = labs.length > 0;
          const hasAsg = assignments.length > 0;
          const hasRes = resources.length > 0;

          return (
            <section
              key={module.id}
              className={cn(
                "overflow-hidden rounded-xl border bg-white transition-[border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                isOpen
                  ? "border-slate-200 shadow-[0_6px_22px_-14px_rgba(15,23,42,0.14)]"
                  : "border-slate-200/90 hover:shadow-[0_4px_16px_-10px_rgba(15,23,42,0.12)]",
              )}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleModule(module.id)}
                className="flex w-full cursor-pointer items-start justify-between gap-4 border-0 bg-white px-6 py-5 text-left transition-colors hover:bg-slate-50/40"
              >
                <div className="flex min-w-0 flex-1 items-start gap-5">
                  <span
                    className={cn(
                      "flex size-12 shrink-0 items-center justify-center rounded-full text-[20px] font-bold tabular-nums",
                      isDone
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-[#E6F4EF] text-[#0A4A3A]",
                    )}
                    aria-hidden="true"
                  >
                    {isDone ? <Check className="size-5" strokeWidth={2.5} /> : number}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="text-[17px] leading-snug font-bold text-slate-900">
                      {module.title}
                    </div>
                    <div className="mt-1 text-[13.5px] text-slate-500">
                      {metaParts.join(" · ")}
                    </div>
                    {progress && (
                      <div className="mt-2.5 flex items-center gap-3">
                        <ProgressBar
                          value={progress.pct}
                          label={`${module.title} progress`}
                          color="#0F7A5F"
                          className="h-1.5 w-36 flex-none"
                        />
                        <span
                          className={cn(
                            "text-[12.5px] font-semibold tabular-nums",
                            isDone ? "text-emerald-700" : "text-slate-700",
                          )}
                        >
                          {progress.pct}% Completed
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <ChevronDown
                  className={cn(
                    "mt-1 size-4.5 shrink-0 text-slate-400 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    isOpen && "rotate-180 text-[#0F7A5F]",
                  )}
                  aria-hidden="true"
                />
              </button>

              <div
                aria-hidden={!isOpen}
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                )}
              >
                <div className="overflow-hidden">
                  <div
                    className={cn(
                      "flex flex-col gap-4 bg-white px-6 pt-1 pb-6 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                      isOpen ? "translate-y-0" : "-translate-y-2",
                    )}
                  >
                  {lessons.length > 0 && (
                    <RoadmapBlock
                      icon={BookOpen}
                      title="Lessons"
                      subtitle={`${lessons.length} ${lessons.length === 1 ? "Lesson" : "Lessons"} · Video lectures`}
                      done={isDone}
                      isLast={!hasLabs && !hasAsg && !hasRes}
                      primaryButton={
                        onPlay && firstUnwatched ? (
                          <Button
                            size="sm"
                            className="h-8.5 rounded-md bg-[#0F7A5F] px-4 text-[12.5px] font-semibold text-white hover:bg-[#0A4A3A]"
                            onClick={() => onPlay(firstUnwatched)}
                          >
                            {progress?.state === "active"
                              ? "Continue"
                              : isDone
                                ? "Review"
                                : "Start"}
                          </Button>
                        ) : undefined
                      }
                    >
                      {lessons.map((lesson) =>
                        onPlay && learning ? (
                          <LessonRow
                            key={lesson.id}
                            lesson={lesson}
                            state={lessonState(learning, lesson.id)}
                            onPlay={onPlay}
                          />
                        ) : (
                          <TimelineRow
                            key={lesson.id}
                            dotState="idle"
                            title={`${lesson.lessonNumber} · ${lesson.title}`}
                            action={
                              lesson.durationFormatted ? (
                                <span className="text-[12px] font-medium text-slate-400 tabular-nums">
                                  {lesson.durationFormatted}
                                </span>
                              ) : null
                            }
                          />
                        ),
                      )}
                    </RoadmapBlock>
                  )}

                  {hasLabs && (
                    <RoadmapBlock
                      icon={Code2}
                      title="Hands-on Labs"
                      subtitle={`${labs.length} ${labs.length === 1 ? "Lab" : "Labs"} · Practice problems`}
                      done={labs.every((l) => l.status === "graded")}
                      isLast={!hasAsg && !hasRes}
                      primaryButton={
                        <Button
                          size="sm"
                          nativeButton={false}
                          render={<Link href={studentSubmissionPath(labs[0].id)} />}
                          className="h-8.5 rounded-md bg-[#0F7A5F] px-4 text-[12.5px] font-semibold text-white hover:bg-[#0A4A3A]"
                        >
                          Start
                        </Button>
                      }
                    >
                      {labs.map((item) => (
                        <ItemRow key={item.id} item={item} />
                      ))}
                    </RoadmapBlock>
                  )}

                  {hasAsg && (
                    <RoadmapBlock
                      icon={FileText}
                      title="Assignments"
                      subtitle={`${assignments.length} ${assignments.length === 1 ? "Assignment" : "Assignments"} · Graded work`}
                      done={assignments.every((a) => a.status === "graded")}
                      isLast={!hasRes}
                    >
                      {assignments.map((item) => (
                        <ItemRow key={item.id} item={item} />
                      ))}
                    </RoadmapBlock>
                  )}

                  {hasRes && (
                    <RoadmapBlock
                      icon={Download}
                      title="Resources"
                      subtitle={`${resources.length} ${resources.length === 1 ? "File" : "Files"} · Study notes & references`}
                      isLast
                    >
                      {resources.map((resource) => (
                        <ResourceRow key={resource.id} resource={resource} />
                      ))}
                    </RoadmapBlock>
                  )}
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
