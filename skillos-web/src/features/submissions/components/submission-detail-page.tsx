"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Sparkles } from "lucide-react";
import { comingSoon } from "@/lib/coming-soon";
import { STUDENT_SUBMISSIONS_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { CheckTone, SubmissionCheckRow, SubmissionDetail } from "../data/types";
import { useLearnerSubmissionQuery } from "../hooks/use-learner-submissions";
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
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DotPill } from "@/components/shared/status-pill";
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
    <Button variant="link" className="h-auto self-start p-0 text-[13px] font-semibold" nativeButton={false} render={<Link href={STUDENT_SUBMISSIONS_PATH} />}>
      <ArrowLeft aria-hidden="true" />
      All submissions
    </Button>
  );
}

function Header({ detail, now }: { detail: SubmissionDetail; now: Date }) {
  const { item, course } = detail;
  const isLab = item.kind === "lab";
  const left = attemptsLeft(item);
  const due = dueLine(item, now);
  const pct = item.score != null ? Math.round((item.score / item.points) * 100) : null;
  const passed =
    item.score != null && (detail.passPoints != null ? item.score >= detail.passPoints : (pct ?? 0) >= 50);

  return (
    <Card className="flex-row flex-wrap items-center justify-between gap-4 rounded-2xl p-[22px]">
      <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-2.5">
        <div className="text-xs font-semibold text-slate-500">
          {item.code} · {course.code} {course.name} · {item.module.split(" · ")[0]}
        </div>
        <h1 className="m-0 text-[26px] font-extrabold text-slate-900">{item.title}</h1>
        {item.status === "graded" && detail.feedback ? (
          <div className="text-[13px] text-slate-600">
            Graded by {detail.feedback.by} on {formatShortDate(detail.feedback.gradedAt)} · {detail.feedback.attemptLabel}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <DotPill tone={isLab ? "accent" : "warning"} label={detail.categoryLabel} dot={false} />
            {detail.language && <DotPill tone="neutral" dot={false} label={<>{detail.language}</>} />}
            <DotPill tone="neutral" dot={false} label={<>{item.points} points{detail.passPoints != null && ` · pass at ${detail.passPoints}`}</>} />
            {isLab ? (
              item.maxAttempts != null && (
                <DotPill tone="neutral" dot={false} label={<>Attempt {Math.max(1, item.attemptsUsed ?? 0)} of {item.maxAttempts}</>} />
              )
            ) : (
              <DotPill tone="neutral" dot={false} label={<>{triesLabel(item)}</>} />
            )}
            {detail.timeLimitMinutes && <DotPill tone="neutral" dot={false} label={<>{detail.timeLimitMinutes}-min limit</>} />}
            {detail.latePolicy && <DotPill tone="neutral" dot={false} label={<>{detail.latePolicy}</>} />}
          </div>
        )}
      </div>

      {item.status === "graded" ? (
        <div className="flex items-center gap-4 rounded-2xl bg-[#E6F7EF] px-5 py-4">
          <div>
            <div className="text-xs font-semibold text-[#166534]">FINAL SCORE</div>
            <div className="text-[34px] font-extrabold text-[#14532D]">
              {item.score} <span className="text-lg text-[#166534]">/ {item.points}</span>
            </div>
          </div>
          <div className="text-[13px] leading-5 text-[#14532D]">
            {pct}% · {passed ? "passed" : "not passed"}
            {detail.classAverage != null && (
              <>
                <br />
                Class average {detail.classAverage}
              </>
            )}
          </div>
        </div>
      ) : item.status === "awaiting" ? (
        <div className="flex flex-col items-end gap-2.5">
          <DotPill tone="info" label="Awaiting instructor grade" />
          {isLab && left != null && left > 0 && (
            <Button variant="outline" size="lg" onClick={() => comingSoon("Resubmitting a lab")}>
              Resubmit · {left} {left === 1 ? "attempt" : "attempts"} left
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-end gap-1.5">
          <DotPill
            tone={item.status === "overdue" ? "destructive" : "warning"}
            label={item.dueAt && item.status === "todo" ? `Due ${formatDateTime(item.dueAt)}` : due.text}
          />
          {item.dueAt && item.status === "todo" && daysUntil(item.dueAt, now) >= 0 && (
            <span className="text-xs text-slate-500">
              {daysUntil(item.dueAt, now) === 0 ? "Due today" : `${daysUntil(item.dueAt, now)} days left`}
            </span>
          )}
        </div>
      )}
    </Card>
  );
}

function ProgressSteps({ steps }: { steps: NonNullable<SubmissionDetail["progress"]> }) {
  return (
    <ol
      aria-label="Submission progress"
      className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3.5 rounded-2xl border border-slate-200 bg-white px-[22px] py-[18px]"
    >
      {steps.map((step) => (
        <li key={step.label} className="flex items-start gap-2.5">
          {step.state === "done" ? (
            <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-[#16A34A] text-white">
              <Check className="size-3.5" aria-hidden="true" />
            </span>
          ) : (
            <span
              className={cn(
                "size-[26px] shrink-0 rounded-full border-2",
                step.state === "current" ? "border-portal-theme-blue bg-[#E8EDFF]" : "border-slate-300",
              )}
              aria-hidden="true"
            />
          )}
          <div>
            <div
              className={cn(
                "text-[13px] font-bold",
                step.state === "current" ? "text-[#2838A6]" : step.state === "pending" ? "text-slate-500" : "text-slate-900",
              )}
            >
              {step.label}
              <span className="sr-only">
                {step.state === "done" ? " (done)" : step.state === "current" ? " (in progress)" : " (not yet)"}
              </span>
            </div>
            <div className="text-xs text-slate-500">{step.detail}</div>
          </div>
        </li>
      ))}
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
        <Button
          variant="link"
          className="h-auto p-0 text-[13px] font-semibold text-[#A5B4FC] hover:text-white"
          onClick={() => comingSoon("Opening a submission in Code Studio")}
        >
          Open in Code Studio
        </Button>
      </div>
      <pre className="m-0 overflow-x-auto p-4 font-mono text-[12.5px] leading-5 whitespace-pre text-slate-300">
        <code>{code.source}</code>
      </pre>
    </section>
  );
}

function Attempts({ attempts }: { attempts: NonNullable<SubmissionDetail["attempts"]> }) {
  return (
    <Card className="rounded-2xl gap-2.5 p-5">
      <CardTitle>Attempts</CardTitle>
      {attempts.rows.map((a) => (
        <div
          key={a.label}
          className={cn(
            "flex flex-wrap items-center gap-3 rounded-xl border p-3 text-[13px]",
            a.counted ? "border-[#E8EDFF] bg-[#F8FAFF]" : "border-[#EEF0F5]",
          )}
        >
          <span className="font-bold">{a.label}</span>
          <span className="text-slate-600">{a.summary}</span>
          <span className="flex-1" />
          {a.counted && <span className="text-xs font-semibold text-[#2838A6]">Counts for your grade</span>}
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

function Brief({ brief }: { brief: NonNullable<SubmissionDetail["brief"]> }) {
  return (
    <Card className="rounded-2xl gap-2.5 p-5">
      <CardTitle>Brief</CardTitle>
      <p className="m-0 text-sm leading-[22px] text-slate-700">{brief.text}</p>
      {brief.tasks.length > 0 && (
        <ol className="m-0 pl-5 text-sm leading-6 text-slate-700">
          {brief.tasks.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      )}
      {brief.files.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-2">
          {brief.files.map((f) => (
            <Button key={f.name} variant="outline" size="lg" onClick={() => comingSoon("Downloading course files")}>
              {f.name}
              {f.size && ` · ${f.size}`}
            </Button>
          ))}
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
  const { item } = detail;
  const isOpenAssignment = item.kind === "assignment" && (item.status === "todo" || item.status === "overdue");
  const lateClosed =
    item.status === "overdue" && (!item.lateWindowClosesAt || new Date(item.lateWindowClosesAt) <= now);
  const isOpenLab = item.kind === "lab" && (item.status === "todo" || item.status === "overdue") && !lateClosed;
  const action = primaryAction(item, now);

  const hasMain =
    detail.feedback || detail.breakdown || detail.tests || detail.code || detail.brief || detail.rubric || detail.attempts;

  return (
    <div className="flex flex-col gap-[18px] pb-12">
      <BackLink />
      <Header detail={detail} now={now} />
      {detail.progress && <ProgressSteps steps={detail.progress} />}

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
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
          {detail.brief && <Brief brief={detail.brief} />}
          {detail.rubric && <Rubric rubric={detail.rubric} precheck={precheck} />}
          {detail.attempts && <Attempts attempts={detail.attempts} />}

          {isOpenLab && (
            <Card className="flex-row flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
              <div className="min-w-0">
                <CardTitle>{action.label === "Preview" ? "Not open yet" : "Ready when you are"}</CardTitle>
                <p className="mt-1 mb-0 text-[13px] text-slate-600">
                  {action.label === "Preview" && item.opensAt
                    ? `This lab opens ${formatDateTime(item.opensAt)}.`
                    : `${triesLabel(item)} used. Your latest attempt is the one graded.`}
                </p>
              </div>
              {action.label !== "Preview" && (
                <Button size="lg" onClick={() => comingSoon("The lab workspace")}>
                  {action.label}
                </Button>
              )}
            </Card>
          )}

          {!hasMain && !isOpenLab && (
            <Card className="rounded-2xl p-5 text-sm text-slate-600">
              {lateClosed
                ? "This item closed before you submitted, so there's nothing to grade."
                : "More detail for this item isn't available yet."}
            </Card>
          )}
        </div>

        <aside className="flex max-w-[420px] flex-[1_1_300px] flex-col gap-4">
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

          {isOpenAssignment && !lateClosed && (
            <AssignmentSubmitPanel detail={detail} precheck={precheck} onPrecheck={setPrecheck} />
          )}

          {item.kind === "assignment" && item.status === "awaiting" && item.submittedAt && (
            <section className="flex flex-col gap-2.5 rounded-2xl border border-[#16A34A] bg-[#E6F7EF] p-5">
              <CardTitle className="text-[#166534]">Submitted</CardTitle>
              <p className="m-0 text-sm leading-[22px] text-[#14532D]">
                Received {formatDateTime(item.submittedAt)}. Your instructor will grade it and you&apos;ll get a notification.
              </p>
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
            <Card className="rounded-2xl gap-2.5 p-5">
              <CardTitle>Need help?</CardTitle>
              <Button variant="outline" size="lg" onClick={() => comingSoon("Messaging your instructor")}>
                Ask the instructor about this {item.kind === "lab" ? "lab" : "assignment"}
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => comingSoon("The AI buddy")}
                className="border-violet-200 text-violet-700 hover:bg-violet-50 hover:text-violet-800"
              >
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
