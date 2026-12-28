"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  Lock,
  Megaphone,
  Pin,
  Sparkles,
} from "lucide-react";
import type { ModuleDto } from "@/services/courses-api";
import { Button } from "@/components/ui/button";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { DotPill } from "@/components/shared/status-pill";
import { STUDENT_SUBMISSIONS_PATH, studentSubmissionPath } from "@/lib/routes";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";
import type { SubmissionItem } from "@/features/submissions/data/types";
import {
  dueLine,
  formatShortDate,
  primaryAction,
  triesLabel,
} from "@/features/submissions/utils/submission-format";
import type { CourseAnnouncement, CourseResource } from "../data/types";
import { useResourceDownload } from "../hooks/use-course-learning";
import { gradeSummary, workStatusPill } from "../utils/course-learning";

export function ResourceButton({
  resource,
  iconOnly = false,
}: {
  resource: CourseResource;
  iconOnly?: boolean;
}) {
  const download = useResourceDownload();
  const [error, setError] = useState("");
  async function open() {
    setError("");
    const popup = window.open("", "_blank");
    if (popup) popup.opener = null;
    try {
      const href = await download.mutateAsync(resource.id);
      if (popup && !popup.closed) {
        popup.location.href = href;
      } else {
        window.location.assign(href);
      }
    } catch (e) {
      popup?.close();
      setError(e instanceof Error ? e.message : "Download failed");
    }
  }

  const label = download.isPending
    ? "Opening…"
    : resource.kind === "LINK"
      ? "Open"
      : "Download";
  const Icon = resource.kind === "LINK" ? ExternalLink : Download;

  return (
    <div className="flex flex-col items-end">
      <Button
        variant="outline"
        size={iconOnly ? "icon" : "sm"}
        disabled={download.isPending}
        aria-label={iconOnly ? `${label} ${resource.title}` : undefined}
        className={cn(
          "cursor-pointer rounded-lg border-[#D5ECE3] bg-white text-[#0F7A5F] shadow-2xs transition-colors hover:border-[#0F7A5F]/40 hover:bg-[#E6F4EF] hover:text-[#0A4A3A]",
          iconOnly ? "size-9" : "h-9 px-3.5 text-[13px] font-semibold",
        )}
        onClick={() => void open()}
      >
        {iconOnly ? (
          <Icon className="size-4" aria-hidden="true" />
        ) : (
          <span className="inline-flex items-center gap-1.5">
            <Icon className="size-3.5" aria-hidden="true" />
            {label}
          </span>
        )}
      </Button>
      {error && (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof FlaskConical;
  title: string;
  description: string;
}) {
  return (
    <div className="font-fustat flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DCECE5] bg-[#F4FAF7]/60 px-6 py-12 text-center">
      <div className="flex size-11 items-center justify-center rounded-xl bg-[#E6F4EF] text-[#0F7A5F]">
        <Icon className="size-5" aria-hidden="true" />
      </div>
      <h3 className="m-0 mt-3 text-[15px] font-bold text-[#1C2421]">{title}</h3>
      <p className="m-0 mt-1 max-w-sm text-[13px] text-[#5A6661]">{description}</p>
    </div>
  );
}

export function LabsTab({ items }: { items: SubmissionItem[] }) {
  const now = useNow();
  const labs = items.filter((item) => item.kind === "lab");

  return (
    <div className="font-fustat flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="m-0 text-[18px] font-bold tracking-tight text-[#1C2421]">
            Labs in this course
          </h2>
          <p className="m-0 mt-0.5 text-[13px] text-[#5A6661]">
            Code is auto-tested on submit; your instructor confirms the final grade.
          </p>
        </div>
        <Link
          href={STUDENT_SUBMISSIONS_PATH}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCECE5] bg-[#F4FAF7] px-3 py-1.5 text-[12.5px] font-semibold text-[#0F7A5F] transition-colors hover:border-[#0F7A5F]/40 hover:bg-[#E6F4EF]"
        >
          All my labs
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {labs.length === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title="No labs published yet"
          description="Hands-on labs and experiments for this course will appear here once released."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {labs.map((lab) => {
            const pill = workStatusPill(lab);
            const action = primaryAction(lab);
            const isPreview =
              lab.status === "todo" &&
              !!lab.opensAt &&
              now !== null &&
              new Date(lab.opensAt).getTime() > now;
            const hasTests = lab.testsPassed != null && lab.testsTotal != null;

            return (
              <div
                key={lab.id}
                className="group flex flex-col gap-4 rounded-xl border border-[#E6EBF0] bg-white p-4 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.06)] transition-all duration-150 hover:border-[#0F7A5F]/40 hover:bg-[#F4FAF7]/35 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F4EF] text-[#0F7A5F]">
                    <FlaskConical className="size-5" aria-hidden="true" />
                  </span>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#5A6661]">
                      <span className="rounded bg-[#F3F6F5] px-1.5 py-0.5 text-[#3C4743]">
                        {lab.code}
                      </span>
                      {lab.module && <span className="truncate">{lab.module}</span>}
                    </div>

                    <h3 className="m-0 text-[15px] leading-snug font-bold text-[#1C2421] transition-colors group-hover:text-[#0F7A5F]">
                      {lab.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[12px] font-medium text-[#5A6661]">
                      <span className="tabular-nums">{lab.points} pts</span>
                      <span aria-hidden="true" className="text-[#CBD5E1]">
                        •
                      </span>
                      <span>{isPreview ? "Opens soon" : triesLabel(lab)}</span>
                      {hasTests && (
                        <>
                          <span aria-hidden="true" className="text-[#CBD5E1]">
                            •
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#0F7A5F] tabular-nums">
                            <CheckCircle2 className="size-3" aria-hidden="true" />
                            Tests {lab.testsPassed}/{lab.testsTotal}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#EDF1F5] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  <DotPill
                    tone={pill.tone}
                    label={pill.label}
                    dot={false}
                    className="text-[11px] font-semibold whitespace-nowrap"
                  />
                  {isPreview ? (
                    <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E6EBF0] bg-[#F7F9F8] px-3.5 text-[12.5px] font-semibold text-[#64748B]">
                      <Lock className="size-3.5" aria-hidden="true" />
                      Locked
                    </span>
                  ) : (
                    <Link
                      href={studentSubmissionPath(lab.id)}
                      className="inline-flex h-9 items-center justify-center rounded-lg bg-[#0F7A5F] px-4 text-[13px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#0B634D]"
                    >
                      {action.label}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AssignmentsTab({ items }: { items: SubmissionItem[] }) {
  const assignments = items.filter((item) => item.kind === "assignment");

  return (
    <div className="font-fustat flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="m-0 text-[18px] font-bold tracking-tight text-[#1C2421]">
            Assignments
          </h2>
          <p className="m-0 mt-0.5 text-[13px] text-[#5A6661]">
            Submit your work before the due date to stay on track.
          </p>
        </div>
        {assignments.length > 0 && (
          <span className="rounded-full bg-[#E6F4EF] px-2.5 py-0.5 text-[12px] font-semibold text-[#0F7A5F] tabular-nums">
            {assignments.length} {assignments.length === 1 ? "item" : "items"}
          </span>
        )}
      </div>

      {assignments.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No assignments published yet"
          description="Course assignments and submission deadlines will appear here when posted."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {assignments.map((item) => {
            const pill = workStatusPill(item);
            const action = primaryAction(item);
            const due = dueLine(item);

            return (
              <div
                key={item.id}
                className="group flex flex-col gap-4 rounded-xl border border-[#E6EBF0] bg-white p-4 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.06)] transition-all duration-150 hover:border-[#0F7A5F]/40 hover:bg-[#F4FAF7]/35 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F4EF] text-[#0F7A5F]">
                    <FileText className="size-5" aria-hidden="true" />
                  </span>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#5A6661]">
                      <span className="rounded bg-[#F3F6F5] px-1.5 py-0.5 text-[#3C4743]">
                        {item.code}
                      </span>
                      {item.module && <span className="truncate">{item.module}</span>}
                    </div>

                    <h3 className="m-0 text-[15px] leading-snug font-bold text-[#1C2421] transition-colors group-hover:text-[#0F7A5F]">
                      {item.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[12px] font-medium text-[#5A6661]">
                      <span className="tabular-nums">{item.points} pts</span>
                      <span aria-hidden="true" className="text-[#CBD5E1]">
                        •
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" aria-hidden="true" />
                        {due.text}
                      </span>
                      {item.submissionFormat && (
                        <>
                          <span aria-hidden="true" className="text-[#CBD5E1]">
                            •
                          </span>
                          <span>{item.submissionFormat}</span>
                        </>
                      )}
                    </div>

                    {item.ai && (
                      <div className="pt-1">
                        <DotPill
                          tone="accent"
                          icon={Sparkles}
                          label={item.ai.label}
                          dot={false}
                          className="text-[11px] font-semibold"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#EDF1F5] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  <DotPill
                    tone={pill.tone}
                    label={pill.label}
                    dot={false}
                    className="text-[11px] font-semibold whitespace-nowrap"
                  />
                  <Link
                    href={studentSubmissionPath(item.id)}
                    className={cn(
                      "inline-flex h-9 items-center justify-center rounded-lg px-4 text-[13px] font-semibold transition-colors",
                      action.primary
                        ? "bg-[#0F7A5F] text-white shadow-2xs hover:bg-[#0B634D]"
                        : "border border-[#D5ECE3] bg-white text-[#0F7A5F] hover:border-[#0F7A5F]/40 hover:bg-[#E6F4EF]",
                    )}
                  >
                    {action.label}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ResourcesTab({
  resources,
  modules = [],
}: {
  resources: CourseResource[];
  modules?: ModuleDto[];
}) {
  const grouped = useMemo(() => {
    const groups = new Map<number | null, CourseResource[]>();
    for (const r of resources) {
      const key = r.moduleNumber ?? null;
      groups.set(key, [...(groups.get(key) ?? []), r]);
    }
    const keys = [...groups.keys()].sort((a, b) => {
      if (a == null) return 1;
      if (b == null) return -1;
      return b - a;
    });
    return keys.map((key) => {
      const mod = key != null ? modules[key - 1] : undefined;
      const heading =
        key == null
          ? "Course Resources"
          : mod
            ? `Module ${key} · ${mod.title}`
            : `Module ${key}`;
      return { key, heading, items: groups.get(key) ?? [] };
    });
  }, [resources, modules]);

  return (
    <div className="font-fustat flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="m-0 text-[18px] font-bold tracking-tight text-[#1C2421]">
            Resources
          </h2>
          <p className="m-0 mt-0.5 text-[13px] text-[#5A6661]">
            Slides, lab manuals, reference PDFs, and study links.
          </p>
        </div>
        {resources.length > 0 && (
          <span className="rounded-full bg-[#E6F4EF] px-2.5 py-0.5 text-[12px] font-semibold text-[#0F7A5F] tabular-nums">
            {resources.length} {resources.length === 1 ? "file" : "files"}
          </span>
        )}
      </div>

      {resources.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No resources published yet"
          description="Downloadable slides, guides, and external references will show up here."
        />
      ) : (
        <div className="flex flex-col gap-5">
          {grouped.map((group) => (
            <div key={String(group.key)} className="flex flex-col gap-2.5">
              <h3 className="m-0 flex items-center gap-2 text-[12.5px] font-bold tracking-wide text-[#0F7A5F] uppercase">
                <span>{group.heading}</span>
                <span className="h-px flex-1 bg-[#DCECE5]" aria-hidden="true" />
              </h3>

              <div className="flex flex-col gap-2">
                {group.items.map((resource) => (
                  <div
                    key={resource.id}
                    className="flex items-center gap-3.5 rounded-xl border border-[#E6EBF0] bg-white px-4 py-3 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.05)] transition-colors hover:border-[#0F7A5F]/40 hover:bg-[#F4FAF7]/35"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F4EF] text-[10px] font-extrabold tracking-wide text-[#0F7A5F]">
                      {resource.kind}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14px] font-bold text-[#1C2421]">
                        {resource.title}
                      </div>
                      <div className="truncate text-[12px] text-[#5A6661]">
                        {resource.meta}
                      </div>
                    </div>
                    <ResourceButton resource={resource} iconOnly />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function GradesTab({ items }: { items: SubmissionItem[] }) {
  const summary = useMemo(() => gradeSummary(items), [items]);
  const relevant = items.filter(
    (i) => i.status === "graded" || i.status === "awaiting" || i.status === "overdue",
  );

  return (
    <div className="font-fustat flex flex-col gap-5">
      <div>
        <h2 className="m-0 text-[18px] font-bold tracking-tight text-[#1C2421]">
          Grades
        </h2>
        <p className="m-0 mt-0.5 text-[13px] text-[#5A6661]">
          Track your scored labs, assignments, and pending reviews.
        </p>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E6EBF0] bg-white p-4">
          <div className="text-[12px] font-semibold text-[#5A6661]">
            Labs · graded points
          </div>
          <div className="mt-1.5 text-[24px] leading-none font-bold text-[#1C2421] tabular-nums">
            {summary.labs.pct != null ? `${summary.labs.pct}%` : "—"}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EDF1F5]">
            <div
              className="h-full rounded-full bg-[#0F7A5F] transition-all duration-300"
              style={{ width: `${summary.labs.pct ?? 0}%` }}
            />
          </div>
          <div className="mt-2 text-[12px] text-[#5A6661] tabular-nums">
            {summary.labs.scored} of {summary.labs.possible} points
          </div>
        </div>

        <div className="rounded-xl border border-[#E6EBF0] bg-white p-4">
          <div className="text-[12px] font-semibold text-[#5A6661]">
            Assignments · graded points
          </div>
          <div className="mt-1.5 text-[24px] leading-none font-bold text-[#1C2421] tabular-nums">
            {summary.assignments.pct != null ? `${summary.assignments.pct}%` : "—"}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EDF1F5]">
            <div
              className="h-full rounded-full bg-[#0F7A5F] transition-all duration-300"
              style={{ width: `${summary.assignments.pct ?? 0}%` }}
            />
          </div>
          <div className="mt-2 text-[12px] text-[#5A6661] tabular-nums">
            {summary.assignments.scored} of {summary.assignments.possible} points
          </div>
        </div>

        <div className="rounded-xl border border-[#DCECE5] bg-[#F4FAF7] p-4">
          <div className="text-[12px] font-semibold text-[#0F7A5F]">
            Overall so far
          </div>
          <div className="mt-1.5 text-[24px] leading-none font-bold text-[#0A4A3A] tabular-nums">
            {summary.overallPct != null ? `${summary.overallPct}%` : "—"}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#DCECE5]">
            <div
              className="h-full rounded-full bg-[#0F7A5F] transition-all duration-300"
              style={{ width: `${summary.overallPct ?? 0}%` }}
            />
          </div>
          <div className="mt-2 text-[12px] text-[#4B5853] tabular-nums">
            {summary.awaiting} {summary.awaiting === 1 ? "item" : "items"} awaiting grade
          </div>
        </div>
      </div>

      {/* Grade Items List */}
      {relevant.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No grades yet"
          description="Grades will appear here once you submit labs or assignments."
        />
      ) : (
        <div className="flex flex-col gap-2.5">
          {relevant.map((item) => {
            const note =
              item.attention?.note ??
              (item.testsPassed != null && item.testsTotal != null
                ? `Auto-tests ${item.testsPassed}/${item.testsTotal}`
                : item.ai?.label ??
                  (item.status === "graded" ? "Graded" : "Waiting for review"));

            return (
              <Link
                key={item.id}
                href={studentSubmissionPath(item.id)}
                className="group flex flex-col gap-3 rounded-xl border border-[#E6EBF0] bg-white p-4 transition-colors hover:border-[#0F7A5F]/40 hover:bg-[#F4FAF7]/35 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#E6F4EF] text-[#0F7A5F]">
                    {item.kind === "lab" ? (
                      <FlaskConical className="size-4" aria-hidden="true" />
                    ) : (
                      <FileText className="size-4" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#5A6661]">
                      <span className="rounded bg-[#F3F6F5] px-1.5 py-0.5 text-[#3C4743]">
                        {item.code}
                      </span>
                      <span>{item.kind === "lab" ? "Lab" : "Assignment"}</span>
                      {item.submittedAt && (
                        <>
                          <span aria-hidden="true" className="text-[#CBD5E1]">
                            •
                          </span>
                          <span>Submitted {formatShortDate(item.submittedAt)}</span>
                        </>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-[14.5px] font-bold text-[#1C2421] group-hover:text-[#0F7A5F]">
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-[12px] text-[#5A6661]">{note}</div>
                  </div>
                </div>

                <div className="shrink-0 sm:text-right">
                  {item.status === "graded" && item.score != null ? (
                    <span className="inline-flex items-center rounded-lg bg-[#E6F4EF] px-3 py-1.5 text-[13.5px] font-bold text-[#0F7A5F] tabular-nums">
                      {item.score} / {item.points}
                    </span>
                  ) : item.status === "awaiting" ? (
                    <span className="inline-flex items-center rounded-lg bg-[#FFF4D6] px-3 py-1.5 text-[12.5px] font-semibold text-[#B45309]">
                      Pending
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-lg bg-red-50 px-3 py-1.5 text-[12.5px] font-semibold text-red-700">
                      Missing
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AnnouncementsTab({
  announcements,
}: {
  announcements: CourseAnnouncement[];
}) {
  return (
    <div className="font-fustat flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="m-0 text-[18px] font-bold tracking-tight text-[#1C2421]">
            Announcements
          </h2>
          <p className="m-0 mt-0.5 text-[13px] text-[#5A6661]">
            Updates, schedules, and important notes from your instructor.
          </p>
        </div>
        {announcements.length > 0 && (
          <span className="rounded-full bg-[#E6F4EF] px-2.5 py-0.5 text-[12px] font-semibold text-[#0F7A5F] tabular-nums">
            {announcements.length} {announcements.length === 1 ? "post" : "posts"}
          </span>
        )}
      </div>

      {announcements.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements yet"
          description="Important updates from your instructor will show up here."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {announcements.map((post) => (
            <article
              key={post.id}
              className={cn(
                "flex gap-3.5 rounded-xl border bg-white p-5 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.06)] transition-colors",
                post.pinned
                  ? "border-[#DCECE5] bg-[#F4FAF7]/45"
                  : "border-[#E6EBF0] hover:border-[#0F7A5F]/35",
              )}
            >
              <InitialsAvatar
                name={post.author}
                className="size-10 shrink-0 bg-[#E6F4EF]"
                textClassName="text-xs font-bold text-[#0A4A3A]"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                  <span className="font-bold text-[#1C2421]">{post.author}</span>
                  <span className="text-[#5A6661]">
                    · {formatShortDate(post.postedAt)}
                  </span>
                  {post.pinned && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF4D6] px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
                      <Pin className="size-3" aria-hidden="true" />
                      Pinned
                    </span>
                  )}
                </div>
                <h3 className="m-0 text-[15.5px] font-bold text-[#1C2421]">
                  {post.title}
                </h3>
                <p className="m-0 whitespace-pre-wrap text-[14px] leading-[1.6] text-[#4B5853]">
                  {post.body}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
