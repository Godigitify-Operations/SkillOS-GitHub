"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Code2, Download, FileText, PlayCircle } from "lucide-react";
import type { LessonDto, ModuleDto } from "@/services/courses-api";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DotPill, type StatusTone } from "@/components/shared/status-pill";
import { ProgressBar } from "@/components/shared/progress-bar";
import type { SubmissionItem } from "@/features/submissions/data/types";
import { dueLine, primaryAction, triesLabel } from "@/features/submissions/utils/submission-format";
import { studentSubmissionPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { CourseLearning, CourseResource, LessonState } from "../data/types";
import { itemsByModule, lessonState, moduleProgress, sortedLessons, type ModuleState } from "../utils/course-learning";
import { ResourceButton } from "./course-work-tabs";

const LESSON_BADGE: Record<LessonState, { tone: StatusTone; label: string; action: string }> = {
  watched: { tone: "positive", label: "Watched", action: "Rewatch" },
  "in-progress": { tone: "info", label: "In progress", action: "Resume" },
  "not-started": { tone: "neutral", label: "Not started", action: "Watch" },
};

const MODULE_BADGE: Record<ModuleState, { tone: StatusTone; label: string } | null> = {
  done: { tone: "positive", label: "Completed" },
  active: { tone: "info", label: "In progress" },
  "not-started": null,
};

function isVideo(lesson: LessonDto) {
  return lesson.lessonType.toLowerCase().includes("video");
}

function Row({
  icon,
  title,
  meta,
  badge,
  action,
  indent,
}: {
  icon: React.ReactNode;
  title: string;
  meta: string;
  badge?: React.ReactNode;
  action: React.ReactNode;
  indent?: boolean;
}) {
  return (
    <li
      className={cn(
        "flex flex-wrap items-center gap-3.5 border-b border-dashed border-[#EEF0F5] py-3 last:border-b-0",
        indent && "sm:pl-11",
      )}
    >
      {icon}
      <div className="min-w-0 flex-1">
        <div className="text-sm leading-5 font-semibold text-slate-900">{title}</div>
        <div className="mt-0.5 text-xs text-slate-500">{meta}</div>
      </div>
      {badge}
      {action}
    </li>
  );
}

function LessonRow({ lesson, state, onPlay }: { lesson: LessonDto; state: LessonState; onPlay: (lesson: LessonDto) => void }) {
  const badge = LESSON_BADGE[state];
  const resume = state === "in-progress";
  const Icon = isVideo(lesson) ? PlayCircle : BookOpen;
  return (
    <Row
      icon={
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF6FF] text-[#1D4ED8]">
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
      }
      title={`${lesson.lessonNumber} · ${lesson.title}`}
      meta={[lesson.lessonType, lesson.durationFormatted].filter(Boolean).join(" · ")}
      badge={<DotPill tone={badge.tone} label={badge.label} dot={false} className="font-semibold whitespace-nowrap" />}
      action={
        <Button
          size="sm"
          variant={resume ? "default" : "outline"}
          className={cn(
            "h-9 rounded-[10px] px-3.5 text-[13px] font-semibold",
            !resume && "border-[#DCE3F5] text-[#364DD2] hover:bg-blue-50 hover:text-[#2838A6]",
          )}
          onClick={() => onPlay(lesson)}
        >
          {badge.action}
        </Button>
      }
    />
  );
}

function itemBadge(item: SubmissionItem): { tone: StatusTone; label: string } {
  if (item.status === "graded" && item.score != null) {
    return {
      tone: "positive",
      label: item.kind === "lab" ? `Passed ${item.score}/${item.points}` : `Graded ${item.score}/${item.points}`,
    };
  }
  if (item.status === "awaiting") {
    return { tone: "info", label: "Awaiting grade" };
  }
  const due = dueLine(item);
  if (due.tone === "red") return { tone: "destructive", label: due.text };
  if (due.tone === "amber") return { tone: "warning", label: due.text };
  return { tone: "neutral", label: due.text };
}

function ItemRow({ item }: { item: SubmissionItem }) {
  const isLab = item.kind === "lab";
  const badge = itemBadge(item);
  const action = primaryAction(item);
  const metaParts = [
    `${item.points} pts`,
    isLab ? triesLabel(item) : item.submissionFormat ?? "File or link",
    item.testsPassed != null && item.testsTotal != null ? `auto-tests ${item.testsPassed}/${item.testsTotal}` : null,
  ].filter(Boolean);

  return (
    <Row
      indent={isLab}
      icon={
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-[10px]",
            isLab ? "bg-[#F3E8FF] text-[#6D28D9]" : "bg-[#FFF1E6] text-[#C2410C]",
          )}
        >
          {isLab ? <Code2 className="size-[18px]" aria-hidden="true" /> : <FileText className="size-[18px]" aria-hidden="true" />}
        </span>
      }
      title={`${item.code} · ${item.title}`}
      meta={metaParts.join(" · ")}
      badge={<DotPill tone={badge.tone} label={badge.label} dot={false} className="font-semibold whitespace-nowrap" />}
      action={
        <Button
          size="sm"
          nativeButton={false}
          variant={action.primary ? "default" : "outline"}
          className={cn(
            "h-9 rounded-[10px] px-3.5 text-[13px] font-semibold",
            !action.primary && "border-[#DCE3F5] text-[#364DD2] hover:bg-blue-50 hover:text-[#2838A6]",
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
    <Row
      icon={
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#ECFDF5] text-[#047857]">
          <Download className="size-[18px]" aria-hidden="true" />
        </span>
      }
      title={resource.title}
      meta={resource.meta}
      action={<ResourceButton resource={resource} />}
    />
  );
}

export function CurriculumTab({ modules, learning, onPlay }: { modules: ModuleDto[]; learning: CourseLearning; onPlay: (lesson: LessonDto) => void }) {
  const byModule = useMemo(() => itemsByModule(learning.items), [learning.items]);
  const activeId = useMemo(
    () => modules.find((m) => moduleProgress(m, learning).state === "active")?.id ?? modules[0]?.id,
    [modules, learning],
  );
  const [open, setOpen] = useState<string[]>(activeId ? [activeId] : []);
  const allOpen = modules.length > 0 && open.length === modules.length;

  if (modules.length === 0) {
    return (
      <Card className="rounded-2xl p-6 text-sm text-slate-600">
        Your instructor hasn&apos;t published the curriculum for this course yet.
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="m-0 text-lg font-bold text-slate-900">Course curriculum</h2>
          <p className="mt-0.5 mb-0 text-[13px] text-slate-500">Modules open as your instructor schedules them.</p>
        </div>
        <Button
          variant="outline"
          className="h-[38px] rounded-[10px] border-slate-200 bg-white px-3.5 text-[13px] font-semibold text-slate-700"
          onClick={() => setOpen(allOpen ? [] : modules.map((m) => m.id))}
        >
          {allOpen ? "Collapse all" : "Expand all"}
        </Button>
      </div>

      <Accordion multiple value={open} onValueChange={(value) => setOpen(value as string[])} className="gap-3">
        {modules.map((module, index) => {
          const number = index + 1;
          const progress = moduleProgress(module, learning);
          const badge = MODULE_BADGE[progress.state];
          const items = byModule.get(number) ?? [];
          const labsCount = items.filter((i) => i.kind === "lab").length;
          const asgCount = items.filter((i) => i.kind === "assignment").length;
          const resources = learning.resources.filter((r) => r.moduleNumber === number);

          const metaParts = [
            module.lessonCountSummary ?? `${module.lessons.length} ${module.lessons.length === 1 ? "lesson" : "lessons"}`,
            labsCount > 0 ? `${labsCount} ${labsCount === 1 ? "lab" : "labs"}` : null,
            asgCount > 0 ? `${asgCount} ${asgCount === 1 ? "assignment" : "assignments"}` : null,
            resources.length > 0 ? `${resources.length} ${resources.length === 1 ? "resource" : "resources"}` : null,
          ].filter(Boolean);

          return (
            <AccordionItem key={module.id} value={module.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white not-last:border-b">
              <AccordionTrigger className="items-center gap-3.5 rounded-none px-[18px] py-4 hover:no-underline">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#E8EDFF] text-[15px] font-extrabold text-[#2838A6]">
                  {String(number).padStart(2, "0")}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="text-[15px] font-bold text-slate-900">{module.title}</span>
                  <span className="text-xs font-normal text-slate-500">{metaParts.join(" · ")}</span>
                  <span className="flex max-w-[360px] items-center gap-2.5">
                    <ProgressBar value={progress.pct} label={`${module.title} progress`} className="flex-1" />
                    <span className="text-xs font-semibold text-slate-700">{progress.pct}%</span>
                  </span>
                </span>
                {badge && <DotPill tone={badge.tone} label={badge.label} dot={false} className="font-semibold" />}
              </AccordionTrigger>
              <AccordionContent className="border-t border-[#EEF0F5] px-[18px] pt-2 pb-3.5">
                <ul className="m-0 list-none p-0">
                  {sortedLessons(module).map((lesson) => (
                    <LessonRow key={lesson.id} lesson={lesson} state={lessonState(learning, lesson.id)} onPlay={onPlay} />
                  ))}
                  {items.map((item) => (
                    <ItemRow key={item.id} item={item} />
                  ))}
                  {resources.map((resource) => (
                    <ResourceRow key={resource.id} resource={resource} />
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </div>
  );
}
