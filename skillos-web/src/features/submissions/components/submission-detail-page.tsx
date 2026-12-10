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
import { Panel, PanelTitle, ProgressBar } from "./submission-parts";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";

const TABLE = "w-full border-separate border-spacing-0 text-[13px]";
const TH = "border-b border-slate-200 bg-[#F3F5FF] p-3 text-left font-semibold text-[#1F1E33]";
const TD = "border-b border-[#EEF0F5] p-3 align-middle text-slate-700 group-last:border-b-0";

const CHECK_TONE: Record<CheckTone, string> = {
  ok: "text-[#166534]",
  warn: "text-[#92400E]",
  flag: "text-[#991B1B]",
  neutral: "text-slate-900",
};

function BackLink() {
  return (
    <Link
      href={STUDENT_SUBMISSIONS_PATH}
      className="flex items-center gap-1.5 self-start text-[13px] font-semibold text-portal-theme-blue hover:text-portal-theme-blue-hover"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      All submissions
    </Link>
  );
}

function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("rounded-full bg-slate-100 px-2.5 py-[5px] text-slate-700", className)}>{children}</span>
  );
}

function SecondaryButton({ children, onClick, className }: { children: React.ReactNode; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-10 cursor-pointer items-center justify-center rounded-[10px] border border-[#DCE3F5] px-3.5 text-[13px] font-semibold text-portal-theme-blue hover:bg-[#F3F5FF]",
        className,
      )}
    >
      {children}
    </button>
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
    <Panel className="flex flex-wrap items-center justify-between gap-4 p-[22px]">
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
            <Chip className={isLab ? "bg-[#F3E8FF] text-[#5B21B6]" : "bg-[#FFF1E6] text-[#9A3412]"}>
              {detail.categoryLabel}
            </Chip>
            {detail.language && <Chip>{detail.language}</Chip>}
            <Chip>
              {item.points} points{detail.passPoints != null && ` · pass at ${detail.passPoints}`}
            </Chip>
            {isLab ? (
              item.maxAttempts != null && (
                <Chip>
                  Attempt {Math.max(1, item.attemptsUsed ?? 0)} of {item.maxAttempts}
                </Chip>
              )
            ) : (
              <Chip>{triesLabel(item)}</Chip>
            )}
            {detail.timeLimitMinutes && <Chip>{detail.timeLimitMinutes}-min limit</Chip>}
            {detail.latePolicy && <Chip>{detail.latePolicy}</Chip>}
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
          <span className="rounded-full bg-[#E8EDFF] px-3 py-1.5 text-[13px] font-bold text-[#2838A6]">
            Awaiting instructor grade
          </span>
          {isLab && left != null && left > 0 && (
            <SecondaryButton onClick={() => comingSoon("Resubmitting a lab")}>
              Resubmit · {left} {left === 1 ? "attempt" : "attempts"} left
            </SecondaryButton>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-end gap-1.5">
          <span
            className={cn(
              "rounded-full px-3 py-1.5 text-[13px] font-bold",
              item.status === "overdue" ? "bg-[#FEE2E2] text-[#991B1B]" : "bg-[#FFF7E6] text-[#92400E]",
            )}
          >
            {item.dueAt && item.status === "todo" ? `Due ${formatDateTime(item.dueAt)}` : due.text}
          </span>
          {item.dueAt && item.status === "todo" && daysUntil(item.dueAt, now) >= 0 && (
            <span className="text-xs text-slate-500">
              {daysUntil(item.dueAt, now) === 0 ? "Due today" : `${daysUntil(item.dueAt, now)} days left`}
            </span>
          )}
        </div>
      )}
    </Panel>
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
    <Panel className="flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PanelTitle>Test results</PanelTitle>
        <span className="text-[13px] text-slate-600">{tests.summary}</span>
      </div>
      <div className="overflow-x-auto">
        <table className={cn(TABLE, "min-w-[520px]")}>
          <thead>
            <tr>
              <th scope="col" className={cn(TH, "w-[40%]")}>Test</th>
              <th scope="col" className={cn(TH, "w-[18%]")}>Result</th>
              <th scope="col" className={cn(TH, "w-[14%]")}>Time</th>
              <th scope="col" className={cn(TH, "w-[28%]")}>Details</th>
            </tr>
          </thead>
          <tbody>
            {tests.rows.map((row) => (
              <tr key={row.name} className="group">
                <td className={cn(TD, "font-semibold text-slate-900")}>{row.name}</td>
                <td className={TD}>
                  <span className={cn("font-bold", row.passed ? "text-[#166534]" : "text-[#991B1B]")}>
                    {row.resultLabel ?? (row.passed ? "Passed" : "Failed")}
                  </span>
                </td>
                <td className={TD}>{row.time ?? "—"}</td>
                <td className={TD}>
                  <span className={row.detailsMono ? "font-mono text-xs" : undefined}>{row.details ?? "—"}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function CodePanel({ code }: { code: NonNullable<SubmissionDetail["code"]> }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#211E3F] bg-[#121025]">
      <div className="flex items-center justify-between bg-[#16132D] px-4 py-3 text-[13px] text-slate-200">
        <span className="font-mono">{code.fileName}</span>
        <button
          type="button"
          onClick={() => comingSoon("Opening a submission in Code Studio")}
          className="cursor-pointer font-semibold text-[#A5B4FC] hover:text-white"
        >
          Open in Code Studio
        </button>
      </div>
      <pre className="m-0 overflow-x-auto p-4 font-mono text-[12.5px] leading-5 whitespace-pre text-slate-300">
        <code>{code.source}</code>
      </pre>
    </section>
  );
}

function Attempts({ attempts }: { attempts: NonNullable<SubmissionDetail["attempts"]> }) {
  return (
    <Panel className="flex flex-col gap-2.5 p-5">
      <PanelTitle>Attempts</PanelTitle>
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
    </Panel>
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
      <PanelTitle>{children}</PanelTitle>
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
    <Panel className="flex flex-col gap-3 p-5">
      <PanelTitle>Score so far</PanelTitle>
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
          <ProgressBar pct={p.score == null ? 0 : (p.score / p.total) * 100} color="#16A34A" label={p.label} />
        </div>
      ))}
    </Panel>
  );
}

function Brief({ brief }: { brief: NonNullable<SubmissionDetail["brief"]> }) {
  return (
    <Panel className="flex flex-col gap-2.5 p-5">
      <PanelTitle>Brief</PanelTitle>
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
            <button
              key={f.name}
              type="button"
              onClick={() => comingSoon("Downloading course files")}
              className="cursor-pointer rounded-[10px] border border-[#DCE3F5] px-3 py-2 text-[13px] font-semibold text-portal-theme-blue hover:bg-[#F3F5FF]"
            >
              {f.name}
              {f.size && ` · ${f.size}`}
            </button>
          ))}
        </div>
      )}
    </Panel>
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
    <Panel className="flex flex-col gap-3 p-5">
      <PanelTitle>Rubric</PanelTitle>
      <div className="overflow-x-auto">
        <table className={cn(TABLE, "min-w-[480px]")}>
          <thead>
            <tr>
              <th scope="col" className={cn(TH, "w-[60%]")}>Criterion</th>
              <th scope="col" className={cn(TH, "w-[20%]")}>Points</th>
              <th scope="col" className={cn(TH, "w-[20%]")}>Pre-check</th>
            </tr>
          </thead>
          <tbody>
            {rubric.map((r, i) => (
              <tr key={r.criterion} className="group">
                <td className={cn(TD, "text-slate-900")}>{r.criterion}</td>
                <td className={TD}>{r.points}</td>
                <td className={TD}>
                  {!precheck ? (
                    "—"
                  ) : i === precheck.missingIndex ? (
                    <span className="font-semibold text-[#92400E]">Missing</span>
                  ) : (
                    <span className="font-semibold text-[#166534]">Covered</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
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
            <Panel className="flex flex-col gap-3 p-5">
              <PanelTitle>Instructor feedback</PanelTitle>
              <div className="flex gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#FDE7D8] text-xs font-bold text-[#9A3412]">
                  {detail.feedback.initials}
                </div>
                <p className="m-0 text-sm leading-[22px] text-slate-700">{detail.feedback.text}</p>
              </div>
            </Panel>
          )}
          {detail.breakdown && (
            <Panel className="flex flex-col gap-3 p-5">
              <PanelTitle>Score breakdown</PanelTitle>
              <div className="overflow-x-auto">
                <table className={cn(TABLE, "min-w-[480px]")}>
                  <thead>
                    <tr>
                      <th scope="col" className={cn(TH, "w-1/2")}>Part</th>
                      <th scope="col" className={cn(TH, "w-1/5")}>Score</th>
                      <th scope="col" className={cn(TH, "w-[30%]")}>Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.breakdown.map((b) => (
                      <tr key={b.part} className="group">
                        <td className={cn(TD, "text-slate-900")}>{b.part}</td>
                        <td className={cn(TD, "font-bold")}>{b.score}</td>
                        <td className={TD}>{b.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
          {detail.tests && <TestResults tests={detail.tests} />}
          {detail.code && <CodePanel code={detail.code} />}
          {detail.brief && <Brief brief={detail.brief} />}
          {detail.rubric && <Rubric rubric={detail.rubric} precheck={precheck} />}
          {detail.attempts && <Attempts attempts={detail.attempts} />}

          {isOpenLab && (
            <Panel className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div className="min-w-0">
                <PanelTitle>{action.label === "Preview" ? "Not open yet" : "Ready when you are"}</PanelTitle>
                <p className="mt-1 mb-0 text-[13px] text-slate-600">
                  {action.label === "Preview" && item.opensAt
                    ? `This lab opens ${formatDateTime(item.opensAt)}.`
                    : `${triesLabel(item)} used. Your latest attempt is the one graded.`}
                </p>
              </div>
              {action.label !== "Preview" && (
                <button
                  type="button"
                  onClick={() => comingSoon("The lab workspace")}
                  className="h-10 cursor-pointer rounded-[10px] bg-portal-theme-blue px-4 text-[13px] font-semibold text-white hover:bg-portal-theme-blue-hover"
                >
                  {action.label}
                </button>
              )}
            </Panel>
          )}

          {!hasMain && !isOpenLab && (
            <Panel className="p-5 text-sm text-slate-600">
              {lateClosed
                ? "This item closed before you submitted, so there's nothing to grade."
                : "More detail for this item isn't available yet."}
            </Panel>
          )}
        </div>

        <aside className="flex max-w-[420px] flex-[1_1_300px] flex-col gap-4">
          {detail.scoreSoFar && <ScoreSoFar score={detail.scoreSoFar} total={item.points} />}

          {detail.aiChecks && (
            <Panel className="flex flex-col gap-3.5 border-[#E9D5FF] p-5">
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
            </Panel>
          )}

          {detail.aiSummary && (
            <Panel className="flex flex-col gap-2.5 border-[#E9D5FF] p-5">
              <PanelTitle>AI review summary</PanelTitle>
              <CheckRows rows={detail.aiSummary.rows} />
              <div className="rounded-xl bg-[#FAF5FF] p-3 text-[13px] leading-5 text-[#3B0764]">{detail.aiSummary.tip}</div>
            </Panel>
          )}

          {isOpenAssignment && !lateClosed && (
            <AssignmentSubmitPanel detail={detail} precheck={precheck} onPrecheck={setPrecheck} />
          )}

          {item.kind === "assignment" && item.status === "awaiting" && item.submittedAt && (
            <section className="flex flex-col gap-2.5 rounded-2xl border border-[#16A34A] bg-[#E6F7EF] p-5">
              <PanelTitle className="text-[#166534]">Submitted</PanelTitle>
              <p className="m-0 text-sm leading-[22px] text-[#14532D]">
                Received {formatDateTime(item.submittedAt)}. Your instructor will grade it and you&apos;ll get a notification.
              </p>
            </section>
          )}

          {item.status === "graded" && detail.reevaluationUntil && (
            <Panel className="flex flex-col gap-2.5 p-5">
              <PanelTitle>Disagree with the grade?</PanelTitle>
              <div className="text-[13px] leading-5 text-slate-600">
                {new Date(detail.reevaluationUntil) > now
                  ? `You can ask for a re-evaluation until ${formatShortDate(detail.reevaluationUntil)}.`
                  : `The re-evaluation window closed on ${formatShortDate(detail.reevaluationUntil)}.`}
              </div>
              {new Date(detail.reevaluationUntil) > now && (
                <SecondaryButton onClick={() => comingSoon("Re-evaluation requests")}>Request re-evaluation</SecondaryButton>
              )}
            </Panel>
          )}

          {item.status !== "graded" && (
            <Panel className="flex flex-col gap-2.5 p-5">
              <PanelTitle>Need help?</PanelTitle>
              <SecondaryButton onClick={() => comingSoon("Messaging your instructor")}>
                Ask the instructor about this {item.kind === "lab" ? "lab" : "assignment"}
              </SecondaryButton>
              <SecondaryButton
                onClick={() => comingSoon("The AI buddy")}
                className="border-[#E9D5FF] text-[#6D28D9] hover:bg-[#FAF5FF]"
              >
                Get a hint from the AI buddy
              </SecondaryButton>
            </Panel>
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
  const { data, isPending, isError, refetch } = useLearnerSubmissionQuery(id);

  if (isPending) return <SubmissionDetailSkeleton />;

  if (isError) {
    return (
      <div className="flex flex-col gap-[18px]">
        <BackLink />
        <Panel className="flex flex-col items-start gap-3 p-6">
          <PanelTitle>We couldn&apos;t load this item</PanelTitle>
          <button
            type="button"
            onClick={() => refetch()}
            className="h-9 cursor-pointer rounded-[10px] bg-portal-theme-blue px-4 text-[13px] font-semibold text-white"
          >
            Try again
          </button>
        </Panel>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col gap-[18px]">
        <BackLink />
        <Panel className="p-6">
          <PanelTitle>We couldn&apos;t find that lab or assignment</PanelTitle>
          <p className="mt-1.5 mb-0 text-sm text-slate-600">It may have been removed from the course.</p>
        </Panel>
      </div>
    );
  }

  return <DetailBody key={data.item.id} detail={data} />;
}
