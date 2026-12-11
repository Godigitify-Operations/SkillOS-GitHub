"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Download, ExternalLink, FileText, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle, CardAction, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DotPill } from "@/components/shared/status-pill";
import { IconTile } from "@/components/shared/icon-tile";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { comingSoon } from "@/lib/coming-soon";
import { STUDENT_SUBMISSIONS_PATH, studentSubmissionPath } from "@/lib/routes";
import type { SubmissionItem } from "@/features/submissions/data/types";
import {
  compareByUrgency,
  dueLine,
  formatShortDate,
  primaryAction,
  STATUS_TONE,
  triesLabel,
} from "@/features/submissions/utils/submission-format";
import type { CourseAnnouncement, CourseResource } from "../data/types";
import { gradeSummary } from "../utils/course-learning";

function EmptyCard({ children }: { children: React.ReactNode }) {
  return <Card className="rounded-2xl p-6 text-sm text-slate-600">{children}</Card>;
}

function StatusCell({ item, now }: { item: SubmissionItem; now: Date }) {
  const due = dueLine(item, now);
  return <DotPill tone={STATUS_TONE[item.status]} label={due.text} dot={false} className="font-semibold whitespace-nowrap" />;
}

function ItemLink({ item, now }: { item: SubmissionItem; now: Date }) {
  const action = primaryAction(item, now);
  return (
    <Button
      variant={action.primary ? "default" : "outline"}
      render={<Link href={studentSubmissionPath(item.id)} />}
    >
      {action.label}
    </Button>
  );
}

export function LabsTab({ items }: { items: SubmissionItem[] }) {
  const [now] = useState(() => new Date());
  const labs = items.filter((i) => i.kind === "lab").sort(compareByUrgency);
  if (labs.length === 0) return <EmptyCard>No labs have been published for this course yet.</EmptyCard>;

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle className="text-lg font-bold">Labs in this course</CardTitle>
        <CardDescription>Code is auto-tested on submit; your instructor confirms the final grade.</CardDescription>
        <CardAction>
          <Button variant="link" className="h-auto p-0" render={<Link href={STUDENT_SUBMISSIONS_PATH} />}>
            All my labs
            <ArrowRight aria-hidden="true" />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <Table className="min-w-[640px]">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[38%]">Lab</TableHead>
              <TableHead className="w-[10%]">Points</TableHead>
              <TableHead className="w-[16%]">Attempts</TableHead>
              <TableHead className="w-[22%]">Status</TableHead>
              <TableHead className="w-[14%]">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {labs.map((lab) => (
              <TableRow key={lab.id}>
                <TableCell className="whitespace-normal">
                  <div className="text-[11px] font-semibold text-slate-500">
                    {lab.code} · {lab.module.split(" · ")[0]}
                  </div>
                  <div className="text-[13px] font-semibold text-slate-900">{lab.title}</div>
                </TableCell>
                <TableCell>{lab.points}</TableCell>
                <TableCell>{triesLabel(lab)}</TableCell>
                <TableCell>
                  <StatusCell item={lab} now={now} />
                </TableCell>
                <TableCell>
                  <ItemLink item={lab} now={now} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export function AssignmentsTab({ items }: { items: SubmissionItem[] }) {
  const [now] = useState(() => new Date());
  const assignments = items.filter((i) => i.kind === "assignment").sort(compareByUrgency);
  if (assignments.length === 0) return <EmptyCard>No assignments have been published for this course yet.</EmptyCard>;

  return (
    <div className="flex flex-col gap-3">
      <h2 className="m-0 text-lg font-bold text-slate-900">Assignments</h2>
      {assignments.map((a) => (
        <Card key={a.id} className="flex-row flex-wrap items-center gap-4 rounded-2xl p-[18px]">
          <IconTile icon={FileText} tone="warning" size="md" />
          <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1">
            <div className="text-[11px] font-semibold text-slate-500">
              {a.code} · {a.module.split(" · ")[0]}
            </div>
            <div className="text-[15px] font-bold text-slate-900">{a.title}</div>
            <div className="text-xs text-slate-500">
              {a.points} points{a.submissionFormat && ` · ${a.submissionFormat}`}
              {a.submittedAt && ` · submitted ${formatShortDate(a.submittedAt)}`}
            </div>
            {a.ai && (
              <div className="mt-1">
                <DotPill tone="accent" icon={Sparkles} label={`AI pre-check · ${a.ai.label}`} className="gap-1 font-semibold" />
              </div>
            )}
          </div>
          <div className="flex flex-col items-end gap-2">
            <StatusCell item={a} now={now} />
            <ItemLink item={a} now={now} />
          </div>
        </Card>
      ))}
    </div>
  );
}

export function ResourcesTab({ resources }: { resources: CourseResource[] }) {
  if (resources.length === 0) return <EmptyCard>No resources have been shared for this course yet.</EmptyCard>;

  const groups = new Map<string, CourseResource[]>();
  for (const r of resources) {
    const key = r.moduleNumber == null ? "Course" : `Module ${r.moduleNumber}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle className="text-lg font-bold">Resources</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1.5">
        {[...groups.entries()].map(([group, rows]) => (
          <section key={group} aria-label={group} className="flex flex-col gap-1.5">
            <h3 className="m-0 pt-3 pb-1 text-xs font-bold tracking-wide text-slate-600 uppercase">{group}</h3>
            {rows.map((r) => (
              <div key={r.id} className="flex items-center gap-3.5 rounded-xl border border-slate-100 px-3 py-2.5">
                <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-emerald-50 text-[10px] font-extrabold text-emerald-700">
                  {r.kind}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900">{r.title}</div>
                  <div className="text-xs text-slate-500">{r.meta}</div>
                </div>
                <Button
                  variant="outline"
                  size="icon-lg"
                  aria-label={`${r.kind === "LINK" ? "Open" : "Download"} ${r.title}`}
                  onClick={() => comingSoon("Course downloads")}
                >
                  {r.kind === "LINK" ? <ExternalLink aria-hidden="true" /> : <Download aria-hidden="true" />}
                </Button>
              </div>
            ))}
          </section>
        ))}
      </CardContent>
    </Card>
  );
}

function GradeCard({ title, value, detail, positive }: { title: string; value: string; detail: string; positive?: boolean }) {
  return (
    <Card className="gap-1 rounded-2xl p-4">
      <div className="text-xs text-slate-500">{title}</div>
      <div className={`text-[22px] font-extrabold ${positive ? "text-emerald-700" : "text-slate-900"}`}>{value}</div>
      <div className="text-xs text-slate-600">{detail}</div>
    </Card>
  );
}

export function GradesTab({ items }: { items: SubmissionItem[] }) {
  const summary = gradeSummary(items);
  const rows = items
    .filter((i) => i.status === "graded" || i.status === "awaiting")
    .sort((a, b) => new Date(a.submittedAt ?? 0).getTime() - new Date(b.submittedAt ?? 0).getTime());
  const pct = (v: number | null) => (v == null ? "—" : `${v}%`);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
        <GradeCard
          title="Labs"
          value={pct(summary.labs.pct)}
          detail={`${summary.labs.scored} of ${summary.labs.possible} graded points`}
        />
        <GradeCard
          title="Assignments"
          value={pct(summary.assignments.pct)}
          detail={`${summary.assignments.scored} of ${summary.assignments.possible} graded points`}
        />
        <GradeCard
          title="Overall so far"
          value={pct(summary.overallPct)}
          detail={summary.awaiting === 0 ? "Nothing awaiting a grade" : `${summary.awaiting} awaiting grade`}
          positive
        />
      </div>
      <p className="m-0 text-xs text-slate-500">
        Your instructor sets how labs and assignments are weighted; until then, the overall is points-based.
      </p>
      {rows.length === 0 ? (
        <EmptyCard>Nothing has been submitted for grading yet.</EmptyCard>
      ) : (
        <Card className="rounded-2xl">
          <CardContent>
            <Table className="min-w-[560px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[44%]">Item</TableHead>
                  <TableHead className="w-[16%]">Type</TableHead>
                  <TableHead className="w-[18%]">Submitted</TableHead>
                  <TableHead className="w-[22%]">Score</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell className="whitespace-normal font-semibold text-slate-900">
                      <Link href={studentSubmissionPath(i.id)} className="hover:underline">
                        {i.code} · {i.title}
                      </Link>
                    </TableCell>
                    <TableCell>{i.kind === "lab" ? "Lab" : "Assignment"}</TableCell>
                    <TableCell>{i.submittedAt ? formatShortDate(i.submittedAt) : "—"}</TableCell>
                    <TableCell>
                      {i.status === "graded" ? (
                        <span className="font-bold text-emerald-700">
                          {i.score} / {i.points}
                        </span>
                      ) : (
                        <span className="font-semibold text-blue-700">Pending</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function postedLabel(iso: string, now: Date): string {
  const hours = Math.round((now.getTime() - new Date(iso).getTime()) / 3_600_000);
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  return formatShortDate(iso);
}

export function AnnouncementsTab({ announcements }: { announcements: CourseAnnouncement[] }) {
  const [now] = useState(() => new Date());
  if (announcements.length === 0) return <EmptyCard>No announcements yet.</EmptyCard>;
  return (
    <div className="flex flex-col gap-3">
      <h2 className="m-0 text-lg font-bold text-slate-900">Announcements</h2>
      {announcements.map((a) => (
        <Card key={a.id} className="flex-row gap-3.5 rounded-2xl p-[18px]">
          <InitialsAvatar name={a.author} color="#FDE7D8" className="size-10" textClassName="text-xs text-orange-800" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              <span className="font-bold">{a.author}</span>
              <span className="text-slate-500">· {postedLabel(a.postedAt, now)}</span>
              {a.pinned && <DotPill tone="warning" label="Pinned" dot={false} className="py-0.5 text-[11px] font-bold" />}
            </div>
            <h3 className="m-0 text-[15px] font-bold text-slate-900">{a.title}</h3>
            <p className="m-0 text-sm leading-[22px] text-slate-700">{a.body}</p>
          </div>
        </Card>
      ))}
    </div>
  );
}
