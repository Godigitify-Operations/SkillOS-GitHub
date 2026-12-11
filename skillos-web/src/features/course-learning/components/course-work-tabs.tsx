"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Download, ExternalLink, FileText, Sparkles } from "lucide-react";
import { api } from "@/api/client";
import type { ModuleDto } from "@/services/courses-api";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DotPill, type StatusTone } from "@/components/shared/status-pill";
import { getInitials } from "@/lib/initials";
import { STUDENT_SUBMISSIONS_PATH, studentSubmissionPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { SubmissionItem } from "@/features/submissions/data/types";
import { dueLine, formatShortDate, primaryAction, triesLabel } from "@/features/submissions/utils/submission-format";
import type { CourseAnnouncement, CourseResource } from "../data/types";
import { gradeSummary } from "../utils/course-learning";

export function ResourceButton({ resource, iconOnly = false }: { resource: CourseResource; iconOnly?: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function open() {
    setPending(true);
    setError("");
    try {
      const result = await api.learnerCourses.download(resource.id);
      if (!result.data) throw new Error("Resource unavailable");
      const url = new URL(result.data.url);
      if (!["http:", "https:"].includes(url.protocol)) throw new Error("Invalid resource link");
      window.location.assign(url.href);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Download failed");
    } finally {
      setPending(false);
    }
  }

  const label = pending ? "Opening…" : resource.kind === "LINK" ? "Open" : "Download";
  const Icon = resource.kind === "LINK" ? ExternalLink : Download;

  return (
    <div className="flex flex-col items-end">
      <Button
        variant="outline"
        size={iconOnly ? "icon" : "sm"}
        disabled={pending}
        aria-label={iconOnly ? `${label} ${resource.title}` : undefined}
        className={cn(
          "rounded-[10px] border-[#DCE3F5] text-[#364DD2] hover:bg-blue-50 hover:text-[#2838A6]",
          iconOnly ? "size-[38px]" : "h-9 px-3 text-[13px] font-semibold",
        )}
        onClick={() => void open()}
      >
        {iconOnly ? <Icon className="size-[18px]" aria-hidden="true" /> : label}
      </Button>
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

function workStatusPill(item: SubmissionItem): { tone: StatusTone; label: string } {
  if (item.status === "graded" && item.score != null) {
    return {
      tone: "positive",
      label: item.kind === "lab" ? `Passed ${item.score}/${item.points}` : `Graded ${item.score}/${item.points}`,
    };
  }
  if (item.status === "awaiting") {
    return {
      tone: "info",
      label: item.kind === "lab" ? "Awaiting grade" : "Under review",
    };
  }
  const due = dueLine(item);
  if (due.tone === "red") return { tone: "destructive", label: due.text };
  if (due.tone === "amber") return { tone: "warning", label: due.text };
  return { tone: "neutral", label: due.text };
}

export function LabsTab({ items }: { items: SubmissionItem[] }) {
  const labs = items.filter((item) => item.kind === "lab");

  return (
    <div className="flex flex-col gap-3.5 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="m-0 text-lg font-bold text-slate-900">Labs in this course</h2>
          <p className="mt-0.5 mb-0 text-[13px] text-slate-500">
            Code is auto-tested on submit; your instructor confirms the final grade.
          </p>
        </div>
        <Link
          href={STUDENT_SUBMISSIONS_PATH}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#364DD2] hover:text-[#2838A6]"
        >
          All my labs
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {labs.length === 0 ? (
        <p className="m-0 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
          No labs have been published yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-separate border-spacing-0 text-[13px]">
            <thead>
              <tr className="bg-[#F3F5FF] text-left font-semibold text-[#1F1E33]">
                <th scope="col" className="w-[34%] border-b border-slate-200 p-3 font-semibold">
                  Lab
                </th>
                <th scope="col" className="w-[12%] border-b border-slate-200 p-3 font-semibold">
                  Points
                </th>
                <th scope="col" className="w-[15%] border-b border-slate-200 p-3 font-semibold">
                  Attempts
                </th>
                <th scope="col" className="w-[13%] border-b border-slate-200 p-3 font-semibold">
                  Auto-tests
                </th>
                <th scope="col" className="w-[16%] border-b border-slate-200 p-3 font-semibold">
                  Status
                </th>
                <th scope="col" className="w-[10%] border-b border-slate-200 p-3 font-semibold">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {labs.map((lab) => {
                const pill = workStatusPill(lab);
                const action = primaryAction(lab);
                const isPreview = lab.status === "todo" && !!lab.opensAt && new Date(lab.opensAt) > new Date();
                return (
                  <tr key={lab.id} className="group">
                    <th scope="row" className="border-b border-[#EEF0F5] p-3 text-left font-semibold group-last:border-b-0">
                      <div className="text-[11px] font-semibold text-slate-500">
                        {lab.code}
                        {lab.module && ` · ${lab.module}`}
                      </div>
                      <div className="text-[13px] font-semibold text-slate-900">{lab.title}</div>
                    </th>
                    <td className="border-b border-[#EEF0F5] p-3 text-slate-700 group-last:border-b-0">{lab.points}</td>
                    <td className="border-b border-[#EEF0F5] p-3 text-slate-700 group-last:border-b-0">
                      {isPreview ? "—" : triesLabel(lab)}
                    </td>
                    <td className="border-b border-[#EEF0F5] p-3 text-slate-700 group-last:border-b-0">
                      {lab.testsPassed != null && lab.testsTotal != null ? `${lab.testsPassed}/${lab.testsTotal}` : "—"}
                    </td>
                    <td className="border-b border-[#EEF0F5] p-3 group-last:border-b-0">
                      <DotPill tone={pill.tone} label={pill.label} dot={false} className="font-semibold whitespace-nowrap" />
                    </td>
                    <td className="border-b border-[#EEF0F5] p-3 group-last:border-b-0">
                      {isPreview ? (
                        <span className="text-slate-500">Locked</span>
                      ) : (
                        <Link
                          href={studentSubmissionPath(lab.id)}
                          className="font-semibold text-[#364DD2] hover:text-[#2838A6]"
                        >
                          {action.label}
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AssignmentsTab({ items }: { items: SubmissionItem[] }) {
  const assignments = items.filter((item) => item.kind === "assignment");

  return (
    <div className="flex flex-col gap-3">
      <h2 className="m-0 text-lg font-bold text-slate-900">Assignments</h2>
      {assignments.length === 0 ? (
        <p className="m-0 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
          No assignments have been published yet.
        </p>
      ) : (
        assignments.map((item) => {
          const pill = workStatusPill(item);
          const action = primaryAction(item);
          const due = dueLine(item);
          const metaParts = [
            `${item.points} points`,
            due.text,
            item.submissionFormat,
          ].filter(Boolean);

          return (
            <div
              key={item.id}
              className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-[18px]"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF1E6] text-[#C2410C]">
                <FileText className="size-5" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1">
                <div className="text-[11px] font-semibold text-slate-500">
                  {item.code}
                  {item.module && ` · ${item.module}`}
                </div>
                <div className="text-[15px] font-bold text-slate-900">{item.title}</div>
                <div className="text-xs text-slate-500">{metaParts.join(" · ")}</div>
                {item.ai && (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3E8FF] px-2 py-0.5 text-[11px] font-semibold text-[#5B21B6]">
                      <Sparkles className="size-3" aria-hidden="true" />
                      {item.ai.label}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex flex-col items-end gap-2">
                <DotPill tone={pill.tone} label={pill.label} dot={false} className="font-semibold whitespace-nowrap" />
                <Button
                  size="sm"
                  nativeButton={false}
                  variant={action.primary ? "default" : "outline"}
                  className={cn(
                    "h-[38px] rounded-[10px] px-4 text-[13px] font-semibold",
                    !action.primary && "border-[#DCE3F5] text-[#364DD2] hover:bg-blue-50 hover:text-[#2838A6]",
                  )}
                  render={<Link href={studentSubmissionPath(item.id)} />}
                >
                  {action.label}
                </Button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

export function ResourcesTab({ resources, modules = [] }: { resources: CourseResource[]; modules?: ModuleDto[] }) {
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
          ? "COURSE RESOURCES"
          : mod
            ? `MODULE ${key} · ${mod.title.toUpperCase()}`
            : `MODULE ${key}`;
      return { key, heading, items: groups.get(key) ?? [] };
    });
  }, [resources, modules]);

  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="m-0 mb-2 text-lg font-bold text-slate-900">Resources</h2>
      {resources.length === 0 ? (
        <p className="m-0 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
          No resources have been published yet.
        </p>
      ) : (
        grouped.map((group) => (
          <div key={String(group.key)} className="flex flex-col gap-1.5">
            <div className="pt-3.5 pb-1 text-xs font-bold tracking-[0.3px] text-slate-600">{group.heading}</div>
            {group.items.map((resource) => (
              <div
                key={resource.id}
                className="flex items-center gap-3.5 rounded-xl border border-[#EEF0F5] px-3 py-2.5"
              >
                <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-[#ECFDF5] text-[10px] font-extrabold text-[#047857]">
                  {resource.kind}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-900">{resource.title}</div>
                  <div className="truncate text-xs text-slate-500">{resource.meta}</div>
                </div>
                <ResourceButton resource={resource} iconOnly />
              </div>
            ))}
          </div>
        ))
      )}
    </div>
  );
}

export function GradesTab({ items }: { items: SubmissionItem[] }) {
  const summary = useMemo(() => gradeSummary(items), [items]);
  const relevant = items.filter((i) => i.status === "graded" || i.status === "awaiting" || i.status === "overdue");

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Labs · graded points</div>
          <div className="mt-1 text-[22px] font-extrabold text-slate-900">
            {summary.labs.pct != null ? `${summary.labs.pct}%` : "—"}
          </div>
          <div className="text-xs text-slate-600">
            {summary.labs.scored} of {summary.labs.possible} graded points
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Assignments · graded points</div>
          <div className="mt-1 text-[22px] font-extrabold text-slate-900">
            {summary.assignments.pct != null ? `${summary.assignments.pct}%` : "—"}
          </div>
          <div className="text-xs text-slate-600">
            {summary.assignments.scored} of {summary.assignments.possible} graded points
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Overall so far</div>
          <div className="mt-1 text-[22px] font-extrabold text-[#166534]">
            {summary.overallPct != null ? `${summary.overallPct}%` : "—"}
          </div>
          <div className="text-xs text-slate-600">
            {summary.awaiting} {summary.awaiting === 1 ? "item" : "items"} awaiting grade
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5">
        {relevant.length === 0 ? (
          <p className="m-0 text-sm text-slate-600">
            Grades will appear here once you submit labs or assignments.
          </p>
        ) : (
          <table className="w-full min-w-[680px] border-separate border-spacing-0 text-[13px]">
            <thead>
              <tr className="bg-[#F3F5FF] text-left font-semibold text-[#1F1E33]">
                <th scope="col" className="w-[32%] border-b border-slate-200 p-3 font-semibold">
                  Item
                </th>
                <th scope="col" className="w-[14%] border-b border-slate-200 p-3 font-semibold">
                  Type
                </th>
                <th scope="col" className="w-[16%] border-b border-slate-200 p-3 font-semibold">
                  Submitted
                </th>
                <th scope="col" className="w-[14%] border-b border-slate-200 p-3 font-semibold">
                  Score
                </th>
                <th scope="col" className="w-[24%] border-b border-slate-200 p-3 font-semibold">
                  Status / Notes
                </th>
              </tr>
            </thead>
            <tbody>
              {relevant.map((item) => (
                <tr key={item.id} className="group">
                  <th scope="row" className="border-b border-[#EEF0F5] p-3 text-left font-semibold text-slate-900 group-last:border-b-0">
                    <Link href={studentSubmissionPath(item.id)} className="hover:text-[#364DD2]">
                      {item.code} · {item.title}
                    </Link>
                  </th>
                  <td className="border-b border-[#EEF0F5] p-3 text-slate-700 group-last:border-b-0">
                    {item.kind === "lab" ? "Lab" : "Assignment"}
                  </td>
                  <td className="border-b border-[#EEF0F5] p-3 text-slate-700 group-last:border-b-0">
                    {item.submittedAt ? formatShortDate(item.submittedAt) : "—"}
                  </td>
                  <td className="border-b border-[#EEF0F5] p-3 font-bold group-last:border-b-0">
                    {item.status === "graded" && item.score != null ? (
                      <span className="text-[#166534]">
                        {item.score} / {item.points}
                      </span>
                    ) : item.status === "awaiting" ? (
                      <span className="font-semibold text-[#2838A6]">Pending</span>
                    ) : (
                      <span className="font-semibold text-rose-700">Missing</span>
                    )}
                  </td>
                  <td className="border-b border-[#EEF0F5] p-3 text-slate-600 group-last:border-b-0">
                    {item.attention?.note ??
                      (item.testsPassed != null && item.testsTotal != null
                        ? `Auto-tests ${item.testsPassed}/${item.testsTotal}`
                        : item.ai?.label ?? (item.status === "graded" ? "Graded" : "Waiting for review"))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function AnnouncementsTab({ announcements }: { announcements: CourseAnnouncement[] }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="m-0 text-lg font-bold text-slate-900">Announcements</h2>
      {announcements.length === 0 ? (
        <p className="m-0 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
          No announcements yet.
        </p>
      ) : (
        announcements.map((post) => (
          <article key={post.id} className="flex gap-3.5 rounded-2xl border border-slate-200 bg-white p-[18px]">
            <Avatar className="size-10 shrink-0">
              <AvatarFallback className="bg-[#FDE7D8] text-xs font-bold text-[#9A3412]">
                {getInitials(post.author)}
              </AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
                <span className="font-bold text-slate-900">{post.author}</span>
                <span className="text-slate-500">· {formatShortDate(post.postedAt)}</span>
                {post.pinned && (
                  <span className="ml-1 rounded-full bg-[#FDE7D8] px-2 py-0.5 text-[11px] font-bold text-[#9A3412]">
                    Pinned
                  </span>
                )}
              </div>
              <h3 className="m-0 text-[15px] font-bold text-slate-900">{post.title}</h3>
              <p className="m-0 whitespace-pre-wrap text-sm leading-[22px] text-slate-700">{post.body}</p>
            </div>
          </article>
        ))
      )}
    </div>
  );
}
