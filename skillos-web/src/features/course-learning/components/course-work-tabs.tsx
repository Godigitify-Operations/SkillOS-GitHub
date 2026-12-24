"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Download, ExternalLink, FileText, Sparkles } from "lucide-react";
import type { ModuleDto } from "@/services/courses-api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IconTile } from "@/components/shared/icon-tile";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { DotPill } from "@/components/shared/status-pill";
import { STUDENT_SUBMISSIONS_PATH, studentSubmissionPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { SubmissionItem } from "@/features/submissions/data/types";
import { dueLine, formatShortDate, primaryAction, triesLabel } from "@/features/submissions/utils/submission-format";
import type { CourseAnnouncement, CourseResource } from "../data/types";
import { useResourceDownload } from "../hooks/use-course-learning";
import { gradeSummary, workStatusPill } from "../utils/course-learning";

export function ResourceButton({ resource, iconOnly = false }: { resource: CourseResource; iconOnly?: boolean }) {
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
        window.open(href, "_blank", "noopener,noreferrer");
      }
    } catch (e) {
      popup?.close();
      setError(e instanceof Error ? e.message : "Download failed");
    }
  }

  const label = download.isPending ? "Opening…" : resource.kind === "LINK" ? "Open" : "Download";
  const Icon = resource.kind === "LINK" ? ExternalLink : Download;

  return (
    <div className="flex flex-col items-end">
      <Button
        variant="outline"
        size={iconOnly ? "icon" : "sm"}
        disabled={download.isPending}
        aria-label={iconOnly ? `${label} ${resource.title}` : undefined}
        className={cn(
          "rounded-[10px] border-border text-primary hover:bg-muted",
          iconOnly ? "size-[38px]" : "h-9 px-3 text-[13px] font-semibold",
        )}
        onClick={() => void open()}
      >
        {iconOnly ? <Icon className="size-[18px]" aria-hidden="true" /> : label}
      </Button>
      {error && (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function LabsTab({ items }: { items: SubmissionItem[] }) {
  const labs = items.filter((item) => item.kind === "lab");

  return (
    <Card className="gap-3.5 rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="m-0 text-lg font-bold text-foreground">Labs in this course</h2>
          <p className="mt-0.5 mb-0 text-[13px] text-muted-foreground">
            Code is auto-tested on submit; your instructor confirms the final grade.
          </p>
        </div>
        <Link
          href={STUDENT_SUBMISSIONS_PATH}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline"
        >
          All my labs
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {labs.length === 0 ? (
        <Card className="rounded-xl bg-muted/40 p-5 text-sm text-muted-foreground shadow-none">
          No labs have been published yet.
        </Card>
      ) : (
        <Table className="min-w-[700px] text-[13px]">
          <TableHeader>
            <TableRow className="bg-muted/60 hover:bg-muted/60">
              <TableHead className="w-[34%] font-semibold text-foreground">Lab</TableHead>
              <TableHead className="w-[12%] font-semibold text-foreground">Points</TableHead>
              <TableHead className="w-[15%] font-semibold text-foreground">Attempts</TableHead>
              <TableHead className="w-[13%] font-semibold text-foreground">Auto-tests</TableHead>
              <TableHead className="w-[16%] font-semibold text-foreground">Status</TableHead>
              <TableHead className="w-[10%] font-semibold text-foreground">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {labs.map((lab) => {
              const pill = workStatusPill(lab);
              const action = primaryAction(lab);
              const isPreview = lab.status === "todo" && !!lab.opensAt && new Date(lab.opensAt) > new Date();
              return (
                <TableRow key={lab.id}>
                  <TableCell className="whitespace-normal">
                    <div className="text-[11px] font-semibold text-muted-foreground">
                      {lab.code}
                      {lab.module && ` · ${lab.module}`}
                    </div>
                    <div className="text-[13px] font-semibold text-foreground">{lab.title}</div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{lab.points}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {isPreview ? "—" : triesLabel(lab)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {lab.testsPassed != null && lab.testsTotal != null ? `${lab.testsPassed}/${lab.testsTotal}` : "—"}
                  </TableCell>
                  <TableCell>
                    <DotPill tone={pill.tone} label={pill.label} dot={false} className="font-semibold whitespace-nowrap" />
                  </TableCell>
                  <TableCell>
                    {isPreview ? (
                      <span className="text-muted-foreground">Locked</span>
                    ) : (
                      <Link
                        href={studentSubmissionPath(lab.id)}
                        className="font-semibold text-primary hover:underline"
                      >
                        {action.label}
                      </Link>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}

export function AssignmentsTab({ items }: { items: SubmissionItem[] }) {
  const assignments = items.filter((item) => item.kind === "assignment");

  return (
    <div className="flex flex-col gap-3">
      <h2 className="m-0 text-lg font-bold text-foreground">Assignments</h2>
      {assignments.length === 0 ? (
        <Card className="rounded-2xl p-5 text-sm text-muted-foreground">
          No assignments have been published yet.
        </Card>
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
            <Card
              key={item.id}
              className="flex-row flex-wrap items-center gap-4 rounded-2xl p-[18px]"
            >
              <IconTile icon={FileText} tone="warning" size="md" />
              <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1">
                <div className="text-[11px] font-semibold text-muted-foreground">
                  {item.code}
                  {item.module && ` · ${item.module}`}
                </div>
                <div className="text-[15px] font-bold text-foreground">{item.title}</div>
                <div className="text-xs text-muted-foreground">{metaParts.join(" · ")}</div>
                {item.ai && (
                  <div className="mt-1 flex flex-wrap gap-1.5">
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
              <div className="flex flex-col items-end gap-2">
                <DotPill tone={pill.tone} label={pill.label} dot={false} className="font-semibold whitespace-nowrap" />
                <Button
                  size="sm"
                  nativeButton={false}
                  variant={action.primary ? "default" : "outline"}
                  className={cn(
                    "h-[38px] rounded-[10px] px-4 text-[13px] font-semibold",
                    !action.primary && "border-border text-primary hover:bg-muted",
                  )}
                  render={<Link href={studentSubmissionPath(item.id)} />}
                >
                  {action.label}
                </Button>
              </div>
            </Card>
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
    <Card className="gap-1.5 rounded-2xl p-5">
      <h2 className="m-0 mb-2 text-lg font-bold text-foreground">Resources</h2>
      {resources.length === 0 ? (
        <Card className="rounded-xl bg-muted/40 p-5 text-sm text-muted-foreground shadow-none">
          No resources have been published yet.
        </Card>
      ) : (
        grouped.map((group) => (
          <div key={String(group.key)} className="flex flex-col gap-1.5">
            <div className="pt-3.5 pb-1 text-xs font-bold tracking-[0.3px] text-muted-foreground">{group.heading}</div>
            {group.items.map((resource) => (
              <div
                key={resource.id}
                className="flex items-center gap-3.5 rounded-xl border border-border/70 px-3 py-2.5"
              >
                <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-emerald-50 text-[10px] font-extrabold text-emerald-700">
                  {resource.kind}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-foreground">{resource.title}</div>
                  <div className="truncate text-xs text-muted-foreground">{resource.meta}</div>
                </div>
                <ResourceButton resource={resource} iconOnly />
              </div>
            ))}
          </div>
        ))
      )}
    </Card>
  );
}

export function GradesTab({ items }: { items: SubmissionItem[] }) {
  const summary = useMemo(() => gradeSummary(items), [items]);
  const relevant = items.filter((i) => i.status === "graded" || i.status === "awaiting" || i.status === "overdue");

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
        <Card className="gap-1 rounded-2xl p-4">
          <div className="text-xs text-muted-foreground">Labs · graded points</div>
          <div className="text-[22px] font-extrabold text-foreground">
            {summary.labs.pct != null ? `${summary.labs.pct}%` : "—"}
          </div>
          <div className="text-xs text-muted-foreground">
            {summary.labs.scored} of {summary.labs.possible} graded points
          </div>
        </Card>
        <Card className="gap-1 rounded-2xl p-4">
          <div className="text-xs text-muted-foreground">Assignments · graded points</div>
          <div className="text-[22px] font-extrabold text-foreground">
            {summary.assignments.pct != null ? `${summary.assignments.pct}%` : "—"}
          </div>
          <div className="text-xs text-muted-foreground">
            {summary.assignments.scored} of {summary.assignments.possible} graded points
          </div>
        </Card>
        <Card className="gap-1 rounded-2xl p-4">
          <div className="text-xs text-muted-foreground">Overall so far</div>
          <div className="text-[22px] font-extrabold text-emerald-700">
            {summary.overallPct != null ? `${summary.overallPct}%` : "—"}
          </div>
          <div className="text-xs text-muted-foreground">
            {summary.awaiting} {summary.awaiting === 1 ? "item" : "items"} awaiting grade
          </div>
        </Card>
      </div>

      <Card className="rounded-2xl p-5">
        {relevant.length === 0 ? (
          <p className="m-0 text-sm text-muted-foreground">
            Grades will appear here once you submit labs or assignments.
          </p>
        ) : (
          <Table className="min-w-[680px] text-[13px]">
            <TableHeader>
              <TableRow className="bg-muted/60 hover:bg-muted/60">
                <TableHead className="w-[32%] font-semibold text-foreground">Item</TableHead>
                <TableHead className="w-[14%] font-semibold text-foreground">Type</TableHead>
                <TableHead className="w-[16%] font-semibold text-foreground">Submitted</TableHead>
                <TableHead className="w-[14%] font-semibold text-foreground">Score</TableHead>
                <TableHead className="w-[24%] font-semibold text-foreground">Status / Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {relevant.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="whitespace-normal font-semibold text-foreground">
                    <Link href={studentSubmissionPath(item.id)} className="hover:text-primary hover:underline">
                      {item.code} · {item.title}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {item.kind === "lab" ? "Lab" : "Assignment"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {item.submittedAt ? formatShortDate(item.submittedAt) : "—"}
                  </TableCell>
                  <TableCell className="font-bold">
                    {item.status === "graded" && item.score != null ? (
                      <span className="text-emerald-700">
                        {item.score} / {item.points}
                      </span>
                    ) : item.status === "awaiting" ? (
                      <span className="font-semibold text-primary">Pending</span>
                    ) : (
                      <span className="font-semibold text-destructive">Missing</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-normal text-muted-foreground">
                    {item.attention?.note ??
                      (item.testsPassed != null && item.testsTotal != null
                        ? `Auto-tests ${item.testsPassed}/${item.testsTotal}`
                        : item.ai?.label ?? (item.status === "graded" ? "Graded" : "Waiting for review"))}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}

export function AnnouncementsTab({ announcements }: { announcements: CourseAnnouncement[] }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="m-0 text-lg font-bold text-foreground">Announcements</h2>
      {announcements.length === 0 ? (
        <Card className="rounded-2xl p-5 text-sm text-muted-foreground">
          No announcements yet.
        </Card>
      ) : (
        announcements.map((post) => (
          <Card key={post.id} className="flex-row gap-3.5 rounded-2xl p-[18px]">
            <InitialsAvatar
              name={post.author}
              className="size-10 shrink-0 bg-amber-100"
              textClassName="text-xs font-bold text-amber-900"
            />
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
                <span className="font-bold text-foreground">{post.author}</span>
                <span className="text-muted-foreground">· {formatShortDate(post.postedAt)}</span>
                {post.pinned && (
                  <DotPill tone="warning" label="Pinned" dot={false} className="ml-1 text-[11px] font-bold" />
                )}
              </div>
              <h3 className="m-0 text-[15px] font-bold text-foreground">{post.title}</h3>
              <p className="m-0 whitespace-pre-wrap text-sm leading-[22px] text-foreground/80">{post.body}</p>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
