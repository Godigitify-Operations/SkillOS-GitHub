"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Award, Calendar, Check, Clock, Code2, Download, FileText, MessageSquare, RotateCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { comingSoon } from "@/lib/coming-soon";
import { STUDENT_SUBMISSIONS_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { CheckTone, SubmissionCheckRow, SubmissionDetail } from "../data/types";
import { useDownloadAttempt, useDownloadBriefFile, useLearnerSubmissionQuery } from "../hooks/use-learner-submissions";
import {
  attemptsLeft,
  daysUntil,
  dueLine,
  formatDateTime,
  formatShortDate,
  primaryAction,
  triesLabel,
} from "../utils/submission-format";
import { AssignmentSubmitPanel, type PrecheckResult } from "./assignment-submit-panel";
import { LabSubmitPanel } from "./lab-submit-panel";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DotPill } from "@/components/shared/status-pill";
import { KindIcon } from "./submission-parts";
import { ProgressBar } from "@/components/shared/progress-bar";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";

const CHECK_TONE: Record<CheckTone, string> = {
  ok: "text-[#166534]",
  warn: "text-[#92400E]",
  flag: "text-[#991B1B]",
  neutral: "text-slate-900",
};

function BackLink() {
  return (
    <Button variant="link" nativeButton={false} className="h-auto self-start p-0 text-[13px] font-semibold" render={<Link href={STUDENT_SUBMISSIONS_PATH} />}>
      <ArrowLeft aria-hidden="true" />
      All submissions
    </Button>
  );
}

function Header({ detail, now, onResubmitLab }: { detail: SubmissionDetail; now: Date; onResubmitLab?: () => void }) {
  const { item, course } = detail;
  const isLab = item.kind === "lab";
  const left = attemptsLeft(item);
  const due = dueLine(item, now);
  const pct = item.score != null ? Math.round((item.score / item.points) * 100) : null;
  const passed =
    item.score != null && (detail.passPoints != null ? item.score >= detail.passPoints : (pct ?? 0) >= 50);

  return (
    <Card className="rounded-2xl border-slate-200 p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
            <KindIcon kind={item.kind} size="sm" />
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
              {item.code}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate font-semibold text-slate-600">
              {course.code} {course.name}
            </span>
            <span aria-hidden="true">·</span>
            <span>{item.module.split(" · ")[0]}</span>
          </div>

          <h1 className="m-0 text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">{item.title}</h1>

          {item.status === "graded" && detail.feedback ? (
            <div className="text-[13px] text-slate-600">
              Graded by <span className="font-semibold text-slate-800">{detail.feedback.by}</span> on{" "}
              {formatShortDate(detail.feedback.gradedAt)} · {detail.feedback.attemptLabel}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-0.5 text-xs font-medium text-slate-600">
              <DotPill tone={isLab ? "accent" : "warning"} label={detail.categoryLabel} dot={false} />
              {detail.language && (
                <span className="inline-flex items-center gap-1.5">
                  <Code2 className="size-3.5 text-slate-400" aria-hidden="true" />
                  {detail.language}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Award className="size-3.5 text-slate-400" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-slate-800">{item.points}</strong> points
                  {detail.passPoints != null && ` · pass at ${detail.passPoints}`}
                </span>
              </span>
              {isLab ? (
                item.maxAttempts != null && (
                  <span className="inline-flex items-center gap-1.5">
                    <RotateCw className="size-3.5 text-slate-400" aria-hidden="true" />
                    Attempt {Math.max(1, item.attemptsUsed ?? 0)} of {item.maxAttempts}
                  </span>
                )
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <RotateCw className="size-3.5 text-slate-400" aria-hidden="true" />
                  {triesLabel(item)}
                </span>
              )}
              {detail.timeLimitMinutes && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-3.5 text-slate-400" aria-hidden="true" />
                  {detail.timeLimitMinutes}-min limit
                </span>
              )}
              {detail.latePolicy && (
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  {detail.latePolicy}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
          {item.status === "graded" ? (
            <div className="flex flex-col items-start gap-2.5 sm:items-end">
              <div className="flex items-center gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
                <div>
                  <div className="text-[11px] font-semibold tracking-wider text-emerald-700 uppercase">Final score</div>
                  <div className="text-3xl font-extrabold text-emerald-950">
                    {item.score} <span className="text-base font-semibold text-emerald-700">/ {item.points}</span>
                  </div>
                </div>
                <div className="border-l border-emerald-200 pl-4 text-xs leading-5 text-emerald-900">
                  <div className="font-semibold">
                    {pct}% · {passed ? "Passed" : "Not passed"}
                  </div>
                  {detail.classAverage != null && <div className="text-emerald-700">Class avg {detail.classAverage}</div>}
                </div>
              </div>
              {isLab && (left == null || left > 0) && onResubmitLab && (
                <Button variant="outline" size="sm" onClick={onResubmitLab}>
                  {left != null ? `Attempt again · ${left} ${left === 1 ? "attempt" : "attempts"} left` : "Attempt again"}
                </Button>
              )}
            </div>
          ) : item.status === "returned" ? (
            <div className="flex flex-col items-start gap-2.5 sm:items-end">
              <DotPill tone="warning" label="Revision requested" />
              {isLab && (left == null || left > 0) && onResubmitLab && (
                <Button variant="outline" size="sm" onClick={onResubmitLab}>
                  {left != null ? `Resubmit · ${left} ${left === 1 ? "attempt" : "attempts"} left` : "Resubmit"}
                </Button>
              )}
            </div>
          ) : item.status === "awaiting" ? (
            <div className="flex flex-col items-start gap-2.5 sm:items-end">
              <DotPill tone="info" label="Awaiting instructor grade" />
              {isLab && (left == null || left > 0) && onResubmitLab && (
                <Button variant="outline" size="sm" onClick={onResubmitLab}>
                  {left != null ? `Resubmit · ${left} ${left === 1 ? "attempt" : "attempts"} left` : "Resubmit"}
                </Button>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-start gap-1.5 sm:items-end">
              {item.dueAt ? (
                <>
                  <DotPill
                    tone={item.status === "overdue" ? "destructive" : "warning"}
                    label={item.status === "todo" ? `Due ${formatDateTime(item.dueAt)}` : due.text}
                  />
                  {item.status === "todo" && daysUntil(item.dueAt, now) >= 0 && (
                    <span className="text-xs font-medium text-slate-500">
                      {daysUntil(item.dueAt, now) === 0 ? "Due today" : `${daysUntil(item.dueAt, now)} days left`}
                    </span>
                  )}
                </>
              ) : (
                <DotPill tone="neutral" icon={Calendar} label="No due date" />
              )}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

function ProgressSteps({ steps }: { steps: NonNullable<SubmissionDetail["progress"]> }) {
  return (
    <ol
      aria-label="Submission progress"
      className="m-0 grid list-none grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-4 sm:grid-cols-3 sm:gap-0"
    >
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        return (
          <li key={step.label} className="relative flex items-center gap-3 sm:pr-4">
            {step.state === "done" ? (
              <span className="relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                <Check className="size-3.5" aria-hidden="true" />
              </span>
            ) : step.state === "current" ? (
              <span
                className="relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-portal-theme-blue bg-indigo-50"
                aria-hidden="true"
              >
                <span className="size-2 rounded-full bg-portal-theme-blue" />
              </span>
            ) : (
              <span
                className="relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-slate-200 bg-white"
                aria-hidden="true"
              >
                <span className="size-1.5 rounded-full bg-slate-300" />
              </span>
            )}

            <div className="min-w-0">
              <div
                className={cn(
                  "text-[13px] font-semibold leading-tight",
                  step.state === "current"
                    ? "text-portal-theme-blue"
                    : step.state === "pending"
                      ? "text-slate-400"
                      : "text-slate-900",
                )}
              >
                {step.label}
                <span className="sr-only">
                  {step.state === "done" ? " (done)" : step.state === "current" ? " (in progress)" : " (not yet)"}
                </span>
              </div>
              <div className="mt-0.5 text-xs text-slate-500">{step.detail}</div>
            </div>

            {!isLast && (
              <div
                aria-hidden="true"
                className={cn(
                  "hidden h-px flex-1 sm:block",
                  step.state === "done" ? "bg-emerald-300" : "bg-slate-200",
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function TestResults({ tests }: { tests: NonNullable<SubmissionDetail["tests"]> }) {
  return (
    <Card className="rounded-2xl gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>Test results</CardTitle>
        <span className="text-[13px] text-slate-600">{tests.summary}</span>
      </div>
      <Table className="min-w-[520px]">
        <TableHeader>
          <TableRow>
            <TableHead className="w-[40%]">Test</TableHead>
            <TableHead className="w-[18%]">Result</TableHead>
            <TableHead className="w-[14%]">Time</TableHead>
            <TableHead className="w-[28%]">Details</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tests.rows.map((row) => (
            <TableRow key={row.name}>
              <TableCell className="whitespace-normal font-semibold text-slate-900">{row.name}</TableCell>
              <TableCell className="whitespace-normal">
                <span className={cn("font-bold", row.passed ? "text-[#166534]" : "text-[#991B1B]")}>
                  {row.resultLabel ?? (row.passed ? "Passed" : "Failed")}
                </span>
              </TableCell>
              <TableCell className="whitespace-normal">{row.time ?? "—"}</TableCell>
              <TableCell className="whitespace-normal">
                <span className={row.detailsMono ? "font-mono text-xs" : undefined}>{row.details ?? "—"}</span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function CodePanel({ code }: { code: NonNullable<SubmissionDetail["code"]> }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#211E3F] bg-[#121025]">
      <div className="flex items-center justify-between bg-[#16132D] px-4 py-3 text-[13px] text-slate-200">
        <span className="font-mono">{code.fileName}</span>
      </div>
      <pre className="m-0 overflow-x-auto p-4 font-mono text-[12.5px] leading-5 whitespace-pre text-slate-300">
        <code>{code.source}</code>
      </pre>
    </section>
  );
}

function Attempts({ workItemId, attempts }: { workItemId: string; attempts: NonNullable<SubmissionDetail["attempts"]> }) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const downloadAttempt = useDownloadAttempt(workItemId);

  async function download(attemptId: string) {
    setDownloadingId(attemptId);
    try {
      const url = await downloadAttempt.mutateAsync(attemptId);
      if (url) {
        window.location.assign(url);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to download submission.");
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <Card className="rounded-2xl gap-2.5 p-5">
      <CardTitle>Attempts</CardTitle>
      {attempts.rows.map((a) => (
        <div
          key={a.id ?? a.label}
          className={cn(
            "flex flex-wrap items-center gap-3 rounded-xl border p-3 text-[13px]",
            a.counted ? "border-[#E8EDFF] bg-[#F8FAFF]" : "border-[#EEF0F5]",
          )}
        >
          <span className="font-bold">{a.label}</span>
          <span className="text-slate-600">{a.summary}</span>
          <span className="flex-1" />
          {a.counted && <span className="text-xs font-semibold text-[#2838A6]">Counts for your grade</span>}
          {a.id && a.hasDownload && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={downloadingId === a.id}
              onClick={() => void download(a.id!)}
            >
              <Download className="size-3.5" aria-hidden="true" />
              {downloadingId === a.id ? "Opening..." : "Download"}
            </Button>
          )}
        </div>
      ))}
      {attempts.note && <div className="text-xs text-slate-500">{attempts.note}</div>}
    </Card>
  );
}

function CheckRows({ rows }: { rows: SubmissionCheckRow[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      {rows.map((r) => (
        <div key={r.label} className="flex justify-between gap-2.5 text-[13px]">
          <span className="text-slate-700">{r.label}</span>
          <span className={cn("text-right font-bold", CHECK_TONE[r.tone])}>{r.value}</span>
        </div>
      ))}
    </div>
  );
}

function AiHeading({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#F3E8FF] text-[#6D28D9]">
        <Sparkles className="size-[18px]" aria-hidden="true" />
      </div>
      <CardTitle>{children}</CardTitle>
    </div>
  );
}

/** `code` spans written with backticks in a suggestion. */
function InlineCode({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("`") && p.endsWith("`") ? (
          <span key={i} className="font-mono text-xs">
            {p.slice(1, -1)}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function ScoreSoFar({ score, total }: { score: NonNullable<SubmissionDetail["scoreSoFar"]>; total: number }) {
  return (
    <Card className="rounded-2xl gap-3 p-5">
      <CardTitle>Score so far</CardTitle>
      <div className="flex items-baseline gap-1.5">
        <span className="text-[34px] font-extrabold">{score.score}</span>
        <span className="text-base text-slate-500">/ {total} provisional</span>
      </div>
      {score.parts.map((p) => (
        <div key={p.label} className="flex flex-col gap-2">
          <div className="flex justify-between text-[13px]">
            <span className="text-slate-600">{p.label}</span>
            <span className={cn("font-bold", p.score == null && "text-[#2838A6]")}>
              {p.score ?? "—"} / {p.total}
            </span>
          </div>
          <ProgressBar value={p.score == null ? 0 : (p.score / p.total) * 100} color="#16A34A" label={p.label} />
        </div>
      ))}
    </Card>
  );
}

function Brief({ workItemId, brief }: { workItemId: string; brief: NonNullable<SubmissionDetail["brief"]> }) {
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const downloadBriefFile = useDownloadBriefFile(workItemId);

  async function handleDownload(file: NonNullable<SubmissionDetail["brief"]>["files"][number], key: string) {
    if (!file.id) {
      toast.error("This attachment cannot be downloaded.");
      return;
    }
    setDownloadingKey(key);
    try {
      const url = await downloadBriefFile.mutateAsync(file.id);
      if (url) {
        if (file.isExternal) {
          window.open(url, "_blank", "noopener,noreferrer");
        } else {
          window.location.assign(url);
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to download attachment.");
    } finally {
      setDownloadingKey(null);
    }
  }

  return (
    <Card className="gap-3 rounded-2xl border-slate-200 p-6">
      <div className="flex items-center gap-2">
        <FileText className="size-4 text-slate-500" aria-hidden="true" />
        <CardTitle className="text-base">Brief</CardTitle>
      </div>
      {brief.text ? (
        /* The authenticated API sanitizes briefs before returning HTML. */
        <div
          className="prose prose-sm max-w-none text-sm leading-relaxed text-slate-700 [&_p]:mb-2.5 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_h1]:mb-2 [&_h1]:text-base [&_h1]:font-bold [&_h2]:mb-1.5 [&_h2]:text-sm [&_h2]:font-bold [&_h3]:mb-1 [&_h3]:text-sm [&_h3]:font-semibold [&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-slate-100 [&_pre]:p-3"
          dangerouslySetInnerHTML={{ __html: brief.text }}
        />
      ) : (
        <p className="m-0 text-sm text-slate-500">No instructions have been added yet.</p>
      )}
      {brief.tasks.length > 0 && (
        <ol className="m-0 space-y-1.5 pl-5 text-sm leading-6 text-slate-700">
          {brief.tasks.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      )}
      {brief.files.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
          {brief.files.map((f, index) => {
            const key = f.id ?? `${f.name}-${index}`;
            const isDownloading = downloadingKey === key;
            return (
              <Button
                key={key}
                type="button"
                variant="outline"
                size="sm"
                disabled={isDownloading}
                onClick={() => void handleDownload(f, key)}
              >
                <Download className="size-3.5" aria-hidden="true" />
                {isDownloading ? "Downloading..." : f.name}
                {f.size && <span className="text-slate-400">· {f.size}</span>}
              </Button>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function Rubric({
  rubric,
  precheck,
}: {
  rubric: NonNullable<SubmissionDetail["rubric"]>;
  precheck: PrecheckResult | null;
}) {
  return (
    <Card className="rounded-2xl gap-3 p-5">
      <CardTitle>Rubric</CardTitle>
      <Table className="min-w-[480px]">
        <TableHeader>
          <TableRow>
            <TableHead className="w-[60%]">Criterion</TableHead>
            <TableHead className="w-[20%]">Points</TableHead>
            <TableHead className="w-[20%]">Pre-check</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rubric.map((r, i) => (
            <TableRow key={r.criterion}>
              <TableCell className="whitespace-normal text-slate-900">{r.criterion}</TableCell>
              <TableCell className="whitespace-normal">{r.points}</TableCell>
              <TableCell className="whitespace-normal">
                {!precheck ? (
                  "—"
                ) : i === precheck.missingIndex ? (
                  <span className="font-semibold text-[#92400E]">Missing</span>
                ) : (
                  <span className="font-semibold text-[#166534]">Covered</span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function DetailBody({ detail }: { detail: SubmissionDetail }) {
  const [now] = useState(() => new Date());
  const [precheck, setPrecheck] = useState<PrecheckResult | null>(null);
  const [resubmittingLab, setResubmittingLab] = useState(false);
  const [replacingAssignment, setReplacingAssignment] = useState(false);
  const { item } = detail;
  const lateClosed =
    item.status === "overdue" && !!item.lateWindowClosesAt && new Date(item.lateWindowClosesAt) <= now;
  const isOpenAssignment = item.kind === "assignment" && (item.status === "todo" || item.status === "overdue") && !lateClosed;
  const isOpenLab = item.kind === "lab" && (item.status === "todo" || item.status === "overdue") && !lateClosed;
  const left = attemptsLeft(item);
  const canResubmitLab =
    item.kind === "lab" &&
    (item.status === "awaiting" || item.status === "returned" || item.status === "graded") &&
    !lateClosed &&
    (left == null || left > 0);
  const canAttemptLab = isOpenLab || (canResubmitLab && resubmittingLab);
  const action = primaryAction(item, now);

  const startResubmitLab = () => {
    setResubmittingLab(true);
    requestAnimationFrame(() => {
      document.getElementById("lab-workspace")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const hasMain =
    detail.feedback || detail.breakdown || detail.tests || detail.code || detail.brief || detail.rubric || detail.attempts;

  return (
    <div className="flex flex-col gap-[18px] pb-12">
      <BackLink />
      <Header
        detail={detail}
        now={now}
        onResubmitLab={canResubmitLab ? startResubmitLab : undefined}
      />
      {detail.progress && <ProgressSteps steps={detail.progress} />}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-8">
          {detail.feedback && (
            <Card className="rounded-2xl gap-3 p-5">
              <CardTitle>Instructor feedback</CardTitle>
              <div className="flex gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#FDE7D8] text-xs font-bold text-[#9A3412]">
                  {detail.feedback.initials}
                </div>
                <p className="m-0 text-sm leading-[22px] text-slate-700">{detail.feedback.text}</p>
              </div>
            </Card>
          )}
          {detail.breakdown && (
            <Card className="rounded-2xl gap-3 p-5">
              <CardTitle>Score breakdown</CardTitle>
              <Table className="min-w-[480px]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-1/2">Part</TableHead>
                    <TableHead className="w-1/5">Score</TableHead>
                    <TableHead className="w-[30%]">Note</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detail.breakdown.map((b) => (
                    <TableRow key={b.part}>
                      <TableCell className="whitespace-normal text-slate-900">{b.part}</TableCell>
                      <TableCell className="whitespace-normal font-bold">{b.score}</TableCell>
                      <TableCell className="whitespace-normal">{b.note}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
          {detail.tests && <TestResults tests={detail.tests} />}
          {detail.code && <CodePanel code={detail.code} />}
          {detail.brief && <Brief workItemId={item.id} brief={detail.brief} />}
          {detail.rubric && <Rubric rubric={detail.rubric} precheck={precheck} />}
          {detail.attempts && <Attempts workItemId={item.id} attempts={detail.attempts} />}

          {isOpenLab && action.label === "Preview" && (
            <Card className="flex-row flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
              <div className="min-w-0">
                <CardTitle>Not open yet</CardTitle>
                <p className="mt-1 mb-0 text-[13px] text-slate-600">
                  {item.opensAt ? `This lab opens ${formatDateTime(item.opensAt)}.` : "This lab is not open yet."}
                </p>
              </div>
            </Card>
          )}

          {canAttemptLab && action.label !== "Preview" && (
            <div id="lab-workspace">
              <LabSubmitPanel
                detail={detail}
                onSubmitted={() => setResubmittingLab(false)}
                onCancel={resubmittingLab ? () => setResubmittingLab(false) : undefined}
              />
            </div>
          )}

          {!hasMain && !canAttemptLab && (
            <Card className="rounded-2xl p-5 text-sm text-slate-600">
              {lateClosed
                ? "This item closed before you submitted, so there's nothing to grade."
                : "More detail for this item isn't available yet."}
            </Card>
          )}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:col-span-4">
          {detail.scoreSoFar && <ScoreSoFar score={detail.scoreSoFar} total={item.points} />}

          {detail.aiChecks && (
            <Card className="rounded-2xl gap-3.5 ring-violet-200 p-5">
              <AiHeading>AI checks</AiHeading>
              <CheckRows rows={detail.aiChecks.rows} />
              {detail.aiChecks.suggestions.length > 0 && (
                <div className="flex flex-col gap-2 rounded-xl bg-[#FAF5FF] p-3 text-[13px] leading-5 text-[#3B0764]">
                  <div className="font-bold">Suggestions</div>
                  {detail.aiChecks.suggestions.map((s, i) => (
                    <div key={s}>
                      {i + 1}. <InlineCode text={s} />
                    </div>
                  ))}
                </div>
              )}
              <div className="text-xs leading-[18px] text-slate-500">
                AI checks are advisory and visible to you and your instructor. They never change your score on their own.
              </div>
            </Card>
          )}

          {detail.aiSummary && (
            <Card className="rounded-2xl gap-2.5 ring-violet-200 p-5">
              <CardTitle>AI review summary</CardTitle>
              <CheckRows rows={detail.aiSummary.rows} />
              <div className="rounded-xl bg-[#FAF5FF] p-3 text-[13px] leading-5 text-[#3B0764]">{detail.aiSummary.tip}</div>
            </Card>
          )}

          {(isOpenAssignment || (item.kind === "assignment" && (item.status === "awaiting" || item.status === "returned") && replacingAssignment)) && (
            <AssignmentSubmitPanel
              detail={detail}
              precheck={precheck}
              onPrecheck={setPrecheck}
              onSubmitted={() => setReplacingAssignment(false)}
            />
          )}

          {item.kind === "assignment" && item.status === "returned" && !replacingAssignment && (
            <section className="flex flex-col gap-2.5 rounded-2xl border border-orange-300 bg-orange-50/70 p-5 dark:border-orange-500/40 dark:bg-orange-500/10">
              <CardTitle className="text-orange-900 dark:text-orange-200">Revision requested</CardTitle>
              <p className="m-0 text-sm leading-[22px] text-orange-900/90 dark:text-orange-200/90">
                Your instructor returned this submission for revision. Review the feedback and upload an updated submission.
              </p>
              {!lateClosed && (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => setReplacingAssignment(true)}
                  className="self-start border-orange-400 text-orange-900 hover:bg-orange-100 dark:text-orange-200"
                >
                  Submit revision
                </Button>
              )}
            </section>
          )}

          {item.kind === "assignment" && item.status === "awaiting" && item.submittedAt && !replacingAssignment && (
            <section className="flex flex-col gap-2.5 rounded-2xl border border-[#16A34A] bg-[#E6F7EF] p-5">
              <CardTitle className="text-[#166534]">Submitted</CardTitle>
              <p className="m-0 text-sm leading-[22px] text-[#14532D]">
                Received {formatDateTime(item.submittedAt)}. Your instructor will grade it and you&apos;ll get a notification.
              </p>
              {!lateClosed && (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => setReplacingAssignment(true)}
                  className="self-start border-[#16A34A] text-[#166534] hover:text-[#14532D]"
                >
                  Replace submission
                </Button>
              )}
            </section>
          )}

          {item.status === "graded" && detail.reevaluationUntil && (
            <Card className="rounded-2xl gap-2.5 p-5">
              <CardTitle>Disagree with the grade?</CardTitle>
              <div className="text-[13px] leading-5 text-slate-600">
                {new Date(detail.reevaluationUntil) > now
                  ? `You can ask for a re-evaluation until ${formatShortDate(detail.reevaluationUntil)}.`
                  : `The re-evaluation window closed on ${formatShortDate(detail.reevaluationUntil)}.`}
              </div>
              {new Date(detail.reevaluationUntil) > now && (
                <Button variant="outline" size="lg" onClick={() => comingSoon("Re-evaluation requests")}>Request re-evaluation</Button>
              )}
            </Card>
          )}

          {item.status !== "graded" && (
            <Card className="gap-2.5 rounded-2xl border-slate-200 p-5">
              <CardTitle className="text-base">Need help?</CardTitle>
              <Button
                variant="outline"
                size="default"
                className="justify-start gap-2"
                onClick={() => comingSoon("Messaging your instructor")}
              >
                <MessageSquare className="size-4 text-slate-500" aria-hidden="true" />
                Ask the instructor about this {item.kind === "lab" ? "lab" : "assignment"}
              </Button>
              <Button
                variant="outline"
                size="default"
                onClick={() => comingSoon("The AI buddy")}
                className="justify-start gap-2 border-violet-200 text-violet-700 hover:bg-violet-50 hover:text-violet-800"
              >
                <Sparkles className="size-4" aria-hidden="true" />
                Get a hint from the AI buddy
              </Button>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}

export function SubmissionDetailSkeleton() {
  return (
    <SkeletonScreen label="Loading submission" className="flex flex-col gap-[18px] pb-12">
      <Skeleton className="h-4 w-32 rounded-md" />
      <Skeleton className="h-36 rounded-2xl" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
        <div className="flex flex-col gap-4 lg:col-span-4">
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      </div>
    </SkeletonScreen>
  );
}

export function SubmissionDetailPage({ id }: { id: string }) {
  const { data, isPending, isError, isRefetching, refetch } = useLearnerSubmissionQuery(id);

  if (isPending) return <SubmissionDetailSkeleton />;

  if (isError) {
    return (
      <div className="flex flex-col gap-[18px]">
        <BackLink />
        <QueryErrorState what="this item" onRetry={() => refetch()} isRetrying={isRefetching} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col gap-[18px]">
        <BackLink />
        <Card className="rounded-2xl p-6">
          <CardTitle>Submission details aren&apos;t available yet</CardTitle>
          <p className="mt-1.5 mb-0 text-sm text-slate-600">Live submission data isn&apos;t connected yet.</p>
        </Card>
      </div>
    );
  }

  return <DetailBody key={data.item.id} detail={data} />;
}
