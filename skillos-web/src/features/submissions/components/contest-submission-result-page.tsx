"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Cpu,
  FileCode2,
  FileText,
  ListChecks,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  XCircle,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { STUDENT_SUBMISSIONS_PATH } from "@/lib/routes";
import { highlightCodeLine } from "@/features/institute-submissions/utils/code-highlight";
import { cn } from "@/lib/utils";
import type {
  LearnerContestQuestionResult,
  LearnerContestResult,
} from "@/services/types/learner-submissions";
import { useLearnerContestResultQuery } from "../hooks/use-learner-submissions";

type ResultTab = "submission" | "analysis" | "evaluation";
type LeaderboardScope = "overall" | "institute";

function formatUtcDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function StatusPill({
  label,
  tone,
}: {
  label: string;
  tone: "green" | "red" | "amber" | "slate";
}) {
  const styles: Record<typeof tone, string> = {
    green: "bg-[#EEFFF4] text-[#15803D] border-[#16A34A]/25",
    red: "bg-[#FEF2F2] text-[#B91C1C] border-[#EF4444]/25",
    amber: "bg-[#FFFBEB] text-[#B45309] border-[#F59E0B]/25",
    slate: "bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        styles[tone],
      )}
    >
      {tone === "green" && <CheckCircle2 className="size-3.5 text-[#16A34A]" aria-hidden="true" />}
      {tone === "red" && <XCircle className="size-3.5 text-[#EF4444]" aria-hidden="true" />}
      {label}
    </span>
  );
}

function questionTone(q: LearnerContestQuestionResult): "green" | "red" | "amber" | "slate" {
  if (q.isCorrect) return "green";
  if (q.statusLabel === "Partial") return "amber";
  if (q.statusLabel === "Not Attempted") return "slate";
  return "red";
}

function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const lower = difficulty.toLowerCase();
  const tone =
    lower === "easy"
      ? "bg-[#EEFFF4] text-[#15803D]"
      : lower === "hard"
        ? "bg-[#FEF2F2] text-[#B91C1C]"
        : "bg-[#FFFBEB] text-[#B45309]";
  return (
    <span className={cn("inline-flex rounded-md px-2 py-0.5 text-xs font-medium", tone)}>
      {difficulty}
    </span>
  );
}

function CardIconBadge({
  bg,
  iconSrc,
  alt,
}: {
  bg: string;
  iconSrc: string;
  alt: string;
}) {
  return (
    <span
      className="flex size-7 shrink-0 items-center justify-center rounded-[5px]"
      style={{ backgroundColor: bg }}
    >
      <img src={iconSrc} alt={alt} className="size-4" />
    </span>
  );
}

function CodeViewer({ code }: { code: string }) {
  const lines = code.split("\n");
  return (
    <div className="max-h-72 overflow-auto rounded-xl border border-[#1B213A] bg-[#0F1429] p-3 font-mono text-[13px] leading-[19.5px] text-slate-100">
      <div className="grid grid-cols-[auto_1fr] gap-x-4">
        {lines.map((line, idx) => (
          <div key={idx} className="contents">
            <span className="select-none text-right text-[#64748B] tabular-nums">{idx + 1}</span>
            <pre className="whitespace-pre-wrap break-all font-mono">
              {highlightCodeLine(line)}
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
}

function SimilarityDonut({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 52;
  const c = 2 * Math.PI * r;
  const dashOffset = c - (clamped / 100) * c;
  const stroke = clamped <= 15 ? "#16A34A" : clamped <= 40 ? "#F59E0B" : "#EF4444";

  return (
    <div className="relative flex size-32 shrink-0 items-center justify-center">
      <svg className="size-32 -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
        <circle cx="64" cy="64" r={r} fill="none" stroke="#E2E8F0" strokeWidth="10" />
        <circle
          cx="64"
          cy="64"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
          {clamped}%
        </span>
        <span className="text-[11px] font-medium text-[#475569]">Similarity</span>
      </div>
    </div>
  );
}

function YourSubmissionTab({ data }: { data: LearnerContestResult }) {
  const [selectedProblemId, setSelectedProblemId] = useState<string>(
    data.questions[0]?.problemId ?? "",
  );
  const [copied, setCopied] = useState(false);

  const activeQuestion =
    data.questions.find((q) => q.problemId === selectedProblemId) ?? data.questions[0];

  const handleCopy = async () => {
    if (!activeQuestion?.sourceCode) return;
    try {
      await navigator.clipboard.writeText(activeQuestion.sourceCode);
      setCopied(true);
      toast.success("Submitted code copied.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Unable to copy code.");
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left 7 columns: Submitted Solution + Test Case Results */}
      <div className="flex flex-col gap-4 lg:col-span-7">
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CardIconBadge bg="#3546CA" iconSrc="/icons/submissions/doc-text.svg" alt="" />
              <h2 className="text-base font-semibold text-[#0F172A]">Your Submitted Solution</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {data.questions.length > 1 && (
                <select
                  aria-label="Select question"
                  value={activeQuestion?.problemId ?? ""}
                  onChange={(e) => setSelectedProblemId(e.target.value)}
                  className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#0F172A]"
                >
                  {data.questions.map((q) => (
                    <option key={q.problemId} value={q.problemId}>
                      {q.code}: {q.title}
                    </option>
                  ))}
                </select>
              )}
              {activeQuestion?.language && (
                <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium capitalize text-[#0F172A]">
                  <FileCode2 className="size-3.5 text-[#3546CA]" aria-hidden="true" />
                  {activeQuestion.language}
                </span>
              )}
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Copy submitted code"
                onClick={handleCopy}
                disabled={!activeQuestion?.sourceCode}
                className="size-9 border-[#E2E8F0]"
              >
                {copied ? <Check className="size-4 text-[#16A34A]" /> : <Copy className="size-4" />}
              </Button>
            </div>
          </div>

          {activeQuestion?.sourceCode ? (
            <CodeViewer code={activeQuestion.sourceCode} />
          ) : (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-xs text-[#64748B]">
              No code was submitted for {activeQuestion?.code ?? "this question"}.
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CardIconBadge
                bg="#3546CA"
                iconSrc="/icons/submissions/exam-multiple-choice.svg"
                alt=""
              />
              <h2 className="text-base font-semibold text-[#0F172A]">Test Case Results</h2>
            </div>
            {activeQuestion && (
              <span className="whitespace-nowrap rounded-full border border-[#16A34A]/20 bg-[#EEFFF4] px-3 py-1 text-xs font-medium text-[#15803D] tabular-nums">
                {activeQuestion.testsPassed} / {activeQuestion.testsTotal} Passed
              </span>
            )}
          </div>

          {activeQuestion && activeQuestion.testResults.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]">
                  <tr>
                    <th className="whitespace-nowrap px-3 py-2 font-medium">#</th>
                    <th className="whitespace-nowrap px-3 py-2 font-medium">Input</th>
                    <th className="whitespace-nowrap px-3 py-2 font-medium">Expected Output</th>
                    <th className="whitespace-nowrap px-3 py-2 font-medium">Your Output</th>
                    <th className="whitespace-nowrap px-3 py-2 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {activeQuestion.testResults.map((tc) => (
                    <tr key={tc.index}>
                      <td className="px-3 py-2.5 text-[#475569] tabular-nums">{tc.index}</td>
                      <td className="max-w-[140px] truncate px-3 py-2.5 font-mono text-[#0F172A]">
                        {tc.input || "—"}
                      </td>
                      <td className="max-w-[140px] truncate px-3 py-2.5 font-mono text-[#0F172A]">
                        {tc.expectedOutput || "—"}
                      </td>
                      <td className="max-w-[140px] truncate px-3 py-2.5 font-mono text-[#0F172A]">
                        {tc.actualOutput || "—"}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {tc.passed === true ? (
                          <StatusPill label="Passed" tone="green" />
                        ) : tc.passed === false ? (
                          <StatusPill label="Failed" tone="red" />
                        ) : (
                          <StatusPill label={tc.verdict ?? "Unrecorded"} tone="slate" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-6 text-center text-xs text-[#64748B]">
              No test case results recorded for this question.
            </p>
          )}
        </section>
      </div>

      {/* Right 5 columns: Assessment Summary + Grading Information */}
      <div className="flex flex-col gap-4 lg:col-span-5">
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)]">
          <div className="mb-3 flex items-center gap-2.5">
            <CardIconBadge
              bg="#3546CA"
              iconSrc="/icons/submissions/network-intelligence.svg"
              alt=""
            />
            <h2 className="text-base font-semibold text-[#0F172A]">Assessment Summary</h2>
          </div>

          <div className="divide-y divide-[#E2E8F0] text-sm">
            <div className="flex items-center justify-between py-2.5">
              <span className="inline-flex items-center gap-2 text-[#0F172A]">
                <FileText className="size-4 text-[#64748B]" aria-hidden="true" />
                Total Marks
              </span>
              <span className="font-semibold text-[#0F172A] tabular-nums">{data.totalMarks}</span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="inline-flex items-center gap-2 text-[#0F172A]">
                <CheckCircle2 className="size-4 text-[#64748B]" aria-hidden="true" />
                Auto-graded Marks
              </span>
              <span className="font-semibold text-[#0F172A] tabular-nums">
                {data.autoGradedMarks}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="inline-flex items-center gap-2 text-[#0F172A]">
                <SlidersHorizontal className="size-4 text-[#64748B]" aria-hidden="true" />
                Manual Adjustment (by Admin)
              </span>
              <span className="font-semibold text-[#0F172A] tabular-nums">
                {data.manualAdjustment !== 0
                  ? `${data.manualAdjustment > 0 ? "+" : ""}${data.manualAdjustment}`
                  : "—"}
              </span>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-xl border border-[#3546CA]/25 bg-[#F8FAFC] px-3 py-2.5">
            <span className="text-sm font-semibold text-[#0F172A]">Final Score</span>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-semibold text-[#5227FF] tabular-nums">
                {data.yourScore}
              </span>
              <span className="text-sm font-semibold text-[#475569] tabular-nums">
                / {data.totalMarks}
              </span>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)]">
          <div className="mb-3 flex items-center gap-2.5">
            <CardIconBadge bg="#3546CA" iconSrc="/icons/submissions/badge-info.svg" alt="" />
            <h2 className="text-base font-semibold text-[#0F172A]">Grading Information</h2>
          </div>

          <div className="divide-y divide-[#E2E8F0] text-sm">
            <div className="flex items-center justify-between py-2.5">
              <span className="inline-flex items-center gap-2 text-[#0F172A]">
                <ShieldCheck className="size-4 text-[#64748B]" aria-hidden="true" />
                Grading Status
              </span>
              <StatusPill
                label={data.status}
                tone={data.status === "Graded" ? "green" : "amber"}
              />
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="inline-flex items-center gap-2 text-[#0F172A]">
                <Calendar className="size-4 text-[#64748B]" aria-hidden="true" />
                Graded On
              </span>
              <span className="text-xs font-medium text-[#0F172A]">
                {formatUtcDateTime(data.gradedAtUtc)}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="inline-flex items-center gap-2 text-[#0F172A]">
                <UserCheck className="size-4 text-[#64748B]" aria-hidden="true" />
                Graded By
              </span>
              <span className="text-xs font-semibold text-[#0F172A]">{data.gradedBy}</span>
            </div>
            {data.evaluation.evaluationType !== data.gradedBy && (
              <div className="flex items-center justify-between py-2.5">
                <span className="inline-flex items-center gap-2 text-[#0F172A]">
                  <Cpu className="size-4 text-[#64748B]" aria-hidden="true" />
                  Evaluation Type
                </span>
                <span className="text-xs font-semibold text-[#0F172A]">
                  {data.evaluation.evaluationType}
                </span>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function QuestionWiseAnalysisTab({ data }: { data: LearnerContestResult }) {
  const [selectedProblemId, setSelectedProblemId] = useState<string>(
    data.questions[0]?.problemId ?? "",
  );
  const [casesExpanded, setCasesExpanded] = useState(true);

  const correctCount = data.questions.filter((q) => q.isCorrect).length;
  const incorrectCount = data.questions.length - correctCount;
  const active =
    data.questions.find((q) => q.problemId === selectedProblemId) ?? data.questions[0];

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CardIconBadge
            bg="#065DBA"
            iconSrc="/icons/submissions/exam-multiple-choice.svg"
            alt=""
          />
          <h2 className="text-lg font-semibold text-[#0F172A]">Question-wise Analysis</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <StatusPill label={`${correctCount} Correct`} tone="green" />
          <StatusPill label={`${incorrectCount} Incorrect`} tone="red" />
          <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs text-[#475569]">
            Total: <strong className="text-[#0F172A]">{data.questions.length} Questions</strong>
            {" · "}
            <strong className="text-[#0F172A]">
              {data.yourScore} / {data.totalMarks} Marks
            </strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Questions Table (7 cols) */}
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] lg:col-span-7">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]">
              <tr>
                <th className="px-3 py-2.5 font-medium">#</th>
                <th className="px-3 py-2.5 font-medium">Question</th>
                <th className="px-3 py-2.5 text-center font-medium">Max Marks</th>
                <th className="px-3 py-2.5 text-center font-medium">Your Marks</th>
                <th className="px-3 py-2.5 text-center font-medium">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {data.questions.map((q) => {
                const isSelected = q.problemId === active?.problemId;
                return (
                  <tr
                    key={q.problemId}
                    onClick={() => setSelectedProblemId(q.problemId)}
                    className={cn(
                      "cursor-pointer transition-colors hover:bg-[#F8FAFC]",
                      isSelected && "bg-[#F8FAFC]",
                    )}
                  >
                    <td className="px-3 py-3 font-semibold text-[#0F172A]">{q.code}</td>
                    <td className="px-3 py-3 font-medium text-[#0F172A]">{q.title}</td>
                    <td className="px-3 py-3 text-center text-[#0F172A] tabular-nums">
                      {q.maxMarks}
                    </td>
                    <td className="px-3 py-3 text-center font-semibold text-[#0F172A] tabular-nums">
                      {q.yourMarks}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <StatusPill
                        label={q.isCorrect ? "Correct" : q.statusLabel}
                        tone={questionTone(q)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Right: Selected Question Detail Panel (5 cols) */}
        {active && (
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/40 p-4 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex rounded-full bg-[#F3E8FF] px-2.5 py-0.5 text-xs font-semibold text-[#7C3AED]">
                  {active.code}
                </span>
                <h3 className="text-sm font-semibold text-[#0F172A]">{active.title}</h3>
              </div>
              <StatusPill
                label={active.isCorrect ? "Correct" : active.statusLabel}
                tone={questionTone(active)}
              />
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-[#E2E8F0] py-3 text-xs">
              <div className="min-w-0">
                <p className="text-[#475569]">Max Marks</p>
                <p className="mt-0.5 font-semibold text-[#0F172A] tabular-nums">
                  {active.maxMarks}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[#475569]">Your Marks</p>
                <p className="mt-0.5 font-semibold text-[#0F172A] tabular-nums">
                  {active.yourMarks}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[#475569]">Difficulty</p>
                <div className="mt-0.5">
                  <DifficultyBadge difficulty={active.difficulty} />
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-[#475569]">Status</p>
                <div className="mt-0.5">
                  <StatusPill label={active.statusLabel} tone={questionTone(active)} />
                </div>
              </div>
            </div>

            {active.prompt && (
              <div>
                <p className="text-xs font-medium text-[#475569]">Question</p>
                {/* The authenticated API sanitizes problem descriptions before returning HTML. */}
                <div
                  className="mt-1.5 text-xs leading-relaxed text-[#0F172A] [&_blockquote]:my-2 [&_blockquote]:rounded-r-lg [&_blockquote]:border-l-2 [&_blockquote]:border-[#3546CA]/30 [&_blockquote]:bg-[#F8FAFC] [&_blockquote]:px-3 [&_blockquote]:py-2 [&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[11px] [&_li]:my-0.5 [&_ol]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:mb-2 [&_p:empty]:hidden [&_p:last-child]:mb-0 [&_strong]:font-semibold [&_ul]:my-1.5 [&_ul]:list-disc [&_ul]:pl-4"
                  dangerouslySetInnerHTML={{ __html: active.prompt }}
                />
              </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
              <button
                type="button"
                onClick={() => setCasesExpanded((v) => !v)}
                className="flex w-full cursor-pointer items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-left"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[#0F172A]">Test Case Results</span>
                  <span className="whitespace-nowrap rounded-full bg-[#16A34A] px-2 py-0.5 text-[11px] font-medium text-[#EEFFF4] tabular-nums">
                    {active.testsPassed} / {active.testsTotal} Passed
                  </span>
                </div>
                {casesExpanded ? (
                  <ChevronDown className="size-4 text-[#64748B]" />
                ) : (
                  <ChevronRight className="size-4 text-[#64748B]" />
                )}
              </button>

              {casesExpanded && (
                <div className="overflow-x-auto">
                  {active.testResults.length > 0 ? (
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E2E8F0] text-[#475569]">
                        <tr>
                          <th className="whitespace-nowrap px-2.5 py-1.5 font-medium">Input</th>
                          <th className="whitespace-nowrap px-2.5 py-1.5 font-medium">Expected</th>
                          <th className="whitespace-nowrap px-2.5 py-1.5 font-medium">Actual</th>
                          <th className="whitespace-nowrap px-2.5 py-1.5 text-right font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {active.testResults.map((tc) => (
                          <tr key={tc.index}>
                            <td className="max-w-[76px] truncate px-2.5 py-2 font-mono text-[#0F172A]">
                              {tc.input || "—"}
                            </td>
                            <td className="max-w-[76px] truncate px-2.5 py-2 font-mono text-[#0F172A]">
                              {tc.expectedOutput || "—"}
                            </td>
                            <td className="max-w-[76px] truncate px-2.5 py-2 font-mono text-[#0F172A]">
                              {tc.actualOutput || "—"}
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-2 text-right">
                              {tc.passed === true ? (
                                <StatusPill label="Passed" tone="green" />
                              ) : tc.passed === false ? (
                                <StatusPill label="Failed" tone="red" />
                              ) : (
                                <StatusPill label={tc.verdict ?? "—"} tone="slate" />
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="p-4 text-center text-xs text-[#64748B]">
                      No test cases recorded.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function EvaluationDetailsTab({ data }: { data: LearnerContestResult }) {
  const stages = [
    {
      label: "Auto Evaluation",
      Icon: Cpu,
      done: data.evaluation.autoEvaluationDone,
      status: data.evaluation.autoEvaluationDone ? "Completed" : "Pending",
    },
    {
      label: "Plagiarism Check",
      Icon: ShieldCheck,
      done: data.evaluation.plagiarismCheckDone,
      status: data.evaluation.plagiarismCheckDone ? "Checked" : "Skipped",
    },
    {
      label: "Admin Review",
      Icon: UserCheck,
      done: data.evaluation.adminReviewDone,
      status: data.evaluation.adminReviewDone ? "Reviewed" : "Pending",
    },
    {
      label: "Final Grading",
      Icon: CheckCircle2,
      done: data.evaluation.finalGradingDone,
      status: data.evaluation.finalGradingDone ? "Finalized" : "Pending",
    },
  ];

  return (
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Evaluation & Review Summary */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)]">
            <div className="mb-5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <CardIconBadge
                  bg="#3546CA"
                  iconSrc="/icons/submissions/exam-multiple-choice.svg"
                  alt=""
                />
                <h2 className="text-base font-semibold leading-tight text-[#0F172A]">
                  Evaluation &amp; Review Summary
                </h2>
              </div>
              <StatusPill
                label={data.evaluation.isFinalized ? "Finalized" : "In Review"}
                tone={data.evaluation.isFinalized ? "green" : "amber"}
              />
            </div>

            {/* 4-Stage Workflow */}
            <div className="relative mb-5 grid grid-cols-4 items-start gap-1">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-4.5 right-[12.5%] left-[12.5%] h-px bg-[#CBD5E1]"
              />
              {stages.map((stage) => {
                const StageIcon = stage.Icon;
                return (
                  <div
                    key={stage.label}
                    className="relative z-10 flex min-w-0 flex-col items-center text-center"
                  >
                    <div
                      className={cn(
                        "flex size-9 items-center justify-center rounded-full ring-4 ring-white",
                        stage.done ? "bg-[#3546CA]" : "bg-[#94A3B8]",
                      )}
                    >
                      <StageIcon className="size-4 text-white" aria-hidden="true" />
                    </div>
                    <span className="mt-2 text-[11px] font-medium leading-tight text-[#0F172A]">
                      {stage.label}
                    </span>
                    <span
                      className={cn(
                        "mt-1 inline-flex items-center gap-0.5 text-[10px] font-semibold",
                        stage.done ? "text-[#15803D]" : "text-[#64748B]",
                      )}
                    >
                      {stage.done && <Check className="size-3" />}
                      {stage.status}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0] text-xs">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#475569]">Evaluation Type</span>
                <span className="font-semibold text-[#0F172A]">
                  {data.evaluation.evaluationType}
                </span>
              </div>
              {data.gradedBy !== data.evaluation.evaluationType && (
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-[#475569]">Graded By</span>
                  <span className="font-semibold text-[#0F172A]">{data.gradedBy}</span>
                </div>
              )}
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#475569]">Graded On</span>
                <span className="font-semibold text-[#0F172A]">
                  {formatUtcDateTime(data.gradedAtUtc)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#475569]">Evaluation Version</span>
                <span className="font-semibold text-[#0F172A]">
                  {data.evaluation.evaluationVersion}
                </span>
              </div>
            </div>
          </section>

          {/* Grading Breakdown Card */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)]">
            <div className="mb-3 flex items-center gap-2.5">
              <CardIconBadge bg="#3546CA" iconSrc="/icons/submissions/star-ribbon.svg" alt="" />
              <h2 className="text-base font-semibold text-[#0F172A]">Grading Breakdown</h2>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#15803D]">
                  <tr>
                    <th className="px-2 py-2 font-semibold">#</th>
                    <th className="px-2 py-2 font-semibold">Question</th>
                    <th className="px-2 py-2 text-center font-semibold">Max</th>
                    <th className="px-2 py-2 text-center font-semibold">Auto</th>
                    <th className="px-2 py-2 text-center font-semibold">Adj.</th>
                    <th className="px-2 py-2 text-center font-semibold">Final</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {data.questions.map((q) => (
                    <tr key={q.problemId}>
                      <td className="px-2 py-2.5 font-semibold text-[#0F172A]">{q.code}</td>
                      <td className="max-w-[140px] truncate px-2 py-2.5 text-[#0F172A]">
                        {q.title}
                      </td>
                      <td className="px-2 py-2.5 text-center text-[#0F172A] tabular-nums">
                        {q.maxMarks}
                      </td>
                      <td className="px-2 py-2.5 text-center text-[#0F172A] tabular-nums">
                        {q.autoGradedMarks}
                      </td>
                      <td className="px-2 py-2.5 text-center text-[#475569] tabular-nums">
                        {q.manualAdjustment !== 0
                          ? `${q.manualAdjustment > 0 ? "+" : ""}${q.manualAdjustment}`
                          : "—"}
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        <span
                          className={cn(
                            "inline-flex min-w-[30px] justify-center rounded px-1.5 py-0.5 font-semibold tabular-nums",
                            q.yourMarks > 0
                              ? "bg-[#EEFFF4] text-[#15803D]"
                              : "bg-[#FEF2F2] text-[#B91C1C]",
                          )}
                        >
                          {q.yourMarks}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-[#E2E8F0] bg-[#F8FAFC] font-semibold text-[#15803D]">
                  <tr>
                    <td colSpan={2} className="px-2 py-2.5 text-center">
                      Total
                    </td>
                    <td className="px-2 py-2.5 text-center tabular-nums">{data.totalMarks}</td>
                    <td className="px-2 py-2.5 text-center tabular-nums">{data.autoGradedMarks}</td>
                    <td className="px-2 py-2.5 text-center tabular-nums">
                      {data.manualAdjustment !== 0
                        ? `${data.manualAdjustment > 0 ? "+" : ""}${data.manualAdjustment}`
                        : "—"}
                    </td>
                    <td className="px-2 py-2.5 text-center">
                      <span className="inline-flex min-w-[36px] justify-center rounded bg-[#EEFFF4] px-1.5 py-0.5 tabular-nums">
                        {data.yourScore}
                      </span>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* AI Plagiarism Detection */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <CardIconBadge bg="#51A233" iconSrc="/icons/submissions/ai-chip.svg" alt="" />
                <h2 className="text-base font-semibold text-[#0F172A]">AI Plagiarism Detection</h2>
              </div>
              <StatusPill
                label={
                  !data.evaluation.plagiarismScanEnabled
                    ? "Not Enabled"
                    : (data.evaluation.similarityPercent ?? 0) <= 15
                      ? "No Plagiarism Detected"
                      : "Review Flagged"
                }
                tone={
                  !data.evaluation.plagiarismScanEnabled
                    ? "slate"
                    : (data.evaluation.similarityPercent ?? 0) <= 15
                      ? "green"
                      : "amber"
                }
              />
            </div>

            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <SimilarityDonut percent={data.evaluation.similarityPercent ?? 0} />
              <div className="w-full flex-1 divide-y divide-[#E2E8F0] text-xs">
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#475569]">Similarity Score</span>
                  <span className="font-semibold text-[#0F172A]">
                    {data.evaluation.similarityPercent != null
                      ? `${data.evaluation.similarityPercent}% (${data.evaluation.similarityPercent <= 15 ? "Low" : "Elevated"})`
                      : "N/A"}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#475569]">Integrity Status</span>
                  <span className="font-semibold text-[#0F172A]">
                    {data.evaluation.integrityNote}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#475569]">Detection Model</span>
                  <span className="font-semibold text-[#0F172A]">TechLearns AI</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#475569]">Checked On</span>
                  <span className="font-semibold text-[#0F172A]">
                    {formatUtcDateTime(data.submittedAtUtc)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Evaluator Notes & Feedback */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)]">
            <div className="mb-3 flex items-center gap-2.5">
              <CardIconBadge bg="#11B8FA" iconSrc="/icons/submissions/notes.svg" alt="" />
              <h2 className="text-base font-semibold text-[#0F172A]">
                Evaluator Notes &amp; Feedback
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-[#475569]">
              {data.evaluation.evaluatorNotes ??
                data.gradingSummaryNote ??
                "Review your per-question test case results and compare any missed edge cases before your next attempt."}
            </p>
          </section>
        </div>
      </div>
  );
}

function LeaderboardAside({ data }: { data: LearnerContestResult }) {
  const [lbScope, setLbScope] = useState<LeaderboardScope>("overall");
  const visibleLbRows = useMemo(
    () =>
      lbScope === "institute"
        ? data.leaderboard.rows.filter((r) => r.isSameInstitute)
        : data.leaderboard.rows,
    [data.leaderboard.rows, lbScope],
  );

  return (
      <aside className="flex flex-col gap-5">
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[#3546CA] via-[#3546CA] to-[#5B72F0] p-4 text-white">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-white/35 bg-[#3546CA]">
              <img src="/icons/submissions/trophy.svg" alt="" className="size-6" />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-semibold leading-tight">Leaderboard</h3>
              <p className="truncate text-xs text-[#E8EDFF]">{data.contestTitle}</p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Leaderboard scope"
            className="mt-3 grid grid-cols-2 border-b border-[#E2E8F0]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={lbScope === "overall"}
              onClick={() => setLbScope("overall")}
              className={cn(
                "-mb-px cursor-pointer border-b-2 py-2.5 text-center text-xs transition-colors",
                lbScope === "overall"
                  ? "border-[#3546CA] font-semibold text-[#3546CA]"
                  : "border-transparent font-medium text-[#475569] hover:text-[#0F172A]",
              )}
            >
              Overall
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={lbScope === "institute"}
              onClick={() => setLbScope("institute")}
              className={cn(
                "-mb-px cursor-pointer border-b-2 py-2.5 text-center text-xs transition-colors",
                lbScope === "institute"
                  ? "border-[#3546CA] font-semibold text-[#3546CA]"
                  : "border-transparent font-medium text-[#475569] hover:text-[#0F172A]",
              )}
            >
              My Institute
            </button>
          </div>

          <div className="mt-3 flex items-center border-b border-[#E2E8F0] px-2 py-1 text-[11px] font-medium text-[#475569]">
            <span className="w-7">#</span>
            <span className="flex-1">Student</span>
            <span className="text-right">Score</span>
          </div>

          <div className="mt-1 flex flex-col gap-1">
            {visibleLbRows.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#64748B]">No rankings available.</p>
            ) : (
              visibleLbRows.map((row) => (
                <div
                  key={`${row.rank}-${row.studentName}`}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-2 py-2 text-xs",
                    row.isCurrentUser
                      ? "border border-[#E2E8F0] bg-[#F8FAFC] font-semibold"
                      : "",
                  )}
                >
                  <span
                    className={cn(
                      "w-6 text-center font-semibold tabular-nums",
                      row.isCurrentUser ? "text-[#3546CA]" : "text-[#475569]",
                    )}
                  >
                    {row.rank}
                  </span>
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white",
                      row.isCurrentUser ? "bg-[#3546CA]" : "bg-[#64748B]",
                    )}
                  >
                    {row.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-[#0F172A]">{row.studentName}</p>
                    {row.rollNumber && (
                      <p className="truncate text-[11px] text-[#475569]">{row.rollNumber}</p>
                    )}
                  </div>
                  <div
                    className={cn(
                      "shrink-0 text-right font-semibold tabular-nums",
                      row.isCurrentUser ? "text-[#3546CA]" : "text-[#0F172A]",
                    )}
                  >
                    {row.score} <span className="font-normal text-[#475569]">/ {row.maxMarks}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-3 grid grid-cols-2 divide-x divide-[#3546CA]/20 rounded-2xl border border-[#3546CA]/20 bg-[#F8FAFC] p-3">
            <div className="pr-2">
              <p className="text-[11px] text-[#475569]">Your Rank</p>
              <p className="mt-0.5 text-base font-bold text-[#3546CA] tabular-nums">
                {data.leaderboard.yourRank ?? "—"}{" "}
                <span className="text-xs font-medium text-[#475569]">
                  / {data.leaderboard.totalParticipants}
                </span>
              </p>
            </div>
            <div className="pl-3">
              <p className="text-[11px] text-[#475569]">Percentile</p>
              <p className="mt-0.5 text-base font-bold text-[#3546CA] tabular-nums">
                {data.leaderboard.percentile != null ? `${data.leaderboard.percentile}%` : "—"}
              </p>
            </div>
          </div>
          {data.leaderboard.totalParticipants <= 1 && (
            <p className="mt-2.5 mb-0 text-center text-[11px] text-[#64748B]">
              First graded submission on the leaderboard so far.
            </p>
          )}
        </section>

        {data.leaderboard.autoIssueCertificate &&
          data.leaderboard.certificateEarned &&
          data.status === "Graded" &&
          data.evaluation.isFinalized && (
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)]">
            <div className="mb-3 flex items-center justify-center gap-2">
              <CardIconBadge bg="#3546CA" iconSrc="/icons/submissions/star-ribbon.svg" alt="" />
              <h3 className="text-base font-semibold text-[#0F172A]">Certificate</h3>
            </div>
            <div className="overflow-hidden rounded-lg border border-black/10">
              <img
                src="/images/submissions/assessment-trophy.png"
                alt="Assessment Certificate"
                className="h-44 w-full object-cover"
              />
            </div>
            <div className="mt-4 flex items-center gap-2">
              <Button
                type="button"
                className="flex-1 bg-gradient-to-r from-[#364DD2] to-[#5227FF] text-xs text-white"
                onClick={() => toast.info("Certificate sharing will be available soon.")}
              >
                Share Certificate
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-[#5029FC] text-xs text-[#512AFC]"
                onClick={() => toast.info("Certificate download will be available soon.")}
              >
                Download
              </Button>
            </div>
          </section>
        )}
      </aside>
  );
}

export function ContestSubmissionResultPage({ contestId }: { contestId: string }) {
  const query = useLearnerContestResultQuery(contestId);
  const [activeTab, setActiveTab] = useState<ResultTab>("submission");

  if (query.isLoading) {
    return (
      <SkeletonScreen label="Loading assessment result">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-10 w-72" />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Skeleton className="h-36 rounded-2xl lg:col-span-7" />
            <Skeleton className="h-36 rounded-2xl lg:col-span-5" />
          </div>
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </SkeletonScreen>
    );
  }

  if (query.isError) {
    return (
      <QueryErrorState
        what="this assessment result"
        description={query.error instanceof Error ? query.error.message : undefined}
        onRetry={() => query.refetch()}
        isRetrying={query.isFetching}
      />
    );
  }

  const data = query.data;
  if (!data) return null;

  return (
    <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-4 pb-8">
      {/* Breadcrumb & Main Heading */}
      <div className="flex flex-col gap-1">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-[#475569]">
          <Link href={STUDENT_SUBMISSIONS_PATH} className="hover:text-[#0F172A]">
            My Assessments
          </Link>
          <ChevronRight className="size-3.5" aria-hidden="true" />
          <span className="truncate">{data.contestTitle}</span>
          <ChevronRight className="size-3.5" aria-hidden="true" />
          <span className="font-semibold text-[#0F172A]">Results</span>
        </nav>
        <h1 className="text-[32px] font-bold leading-10 tracking-tight text-[#0F172A]">
          Assessment Result
        </h1>
        <p className="text-sm text-[#475569]">
          Here&apos;s your result for {data.contestTitle}. Review your score, test case results, and
          feedback.
        </p>
      </div>

      {/* Two-column body: Main 3-tab workspace + Persistent Leaderboard & Certificate */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1fr_330px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* Top Row: Assessment Overview Card + Your Score Card */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <article className="flex flex-col items-start gap-4 rounded-2xl border border-[#3546CA]/20 bg-[#EBECFF] p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)] sm:flex-row sm:items-center lg:col-span-7">
          <div className="h-28 w-36 shrink-0 overflow-hidden rounded-xl border border-black/10 bg-black/20">
            <img
              src="/images/submissions/assessment-trophy.png"
              alt={data.contestTitle}
              className="size-full object-cover"
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-xl font-semibold text-[#0F172A]">
                {data.contestTitle}
              </h2>
              <span
                className={cn(
                  "rounded-full px-3 py-0.5 text-xs font-medium text-white",
                  data.status === "Graded" ? "bg-[#16A34A]" : "bg-[#F59E0B]",
                )}
              >
                {data.status}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 border-t border-[#E2E8F0]/70 pt-2 text-xs">
              <div>
                <p className="text-[#475569]">Submitted on</p>
                <p className="mt-0.5 font-semibold text-[#0F172A]">
                  {formatUtcDateTime(data.submittedAtUtc)}
                </p>
              </div>
              <div className="border-l border-[#E2E8F0]/70 pl-3">
                <p className="text-[#475569]">Duration</p>
                <p className="mt-0.5 font-semibold text-[#0F172A]">{data.durationMinutes} minutes</p>
              </div>
              <div className="border-l border-[#E2E8F0]/70 pl-3">
                <p className="text-[#475569]">Total Marks</p>
                <p className="mt-0.5 font-semibold text-[#0F172A] tabular-nums">
                  {data.totalMarks}
                </p>
              </div>
            </div>
          </div>
        </article>

        <article className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F5FFF5] p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)] lg:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#0F172A]">Your Score</p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-4xl font-bold leading-none text-[#3546CA] tabular-nums">
                  {data.yourScore}
                </span>
                <span className="text-xl font-semibold text-[#475569] tabular-nums">
                  / {data.totalMarks}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-center rounded-2xl border border-[#E2E8F0] bg-white px-4 py-2 shadow-xs">
              <span className="text-lg font-semibold text-[#0F172A] tabular-nums">
                {data.accuracyPercent}%
              </span>
              <span className="text-[11px] font-medium text-[#475569]">Accuracy</span>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-[#E2E8F0]/70 pt-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#16A34A] text-white">
              <Check className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-[#15803D]">
                {data.gradedBy.toLowerCase().includes("auto")
                  ? data.gradedBy
                  : `Graded by ${data.gradedBy}`}
              </p>
              <p className="text-xs font-medium text-[#475569]">
                {data.gradingSummaryNote}
              </p>
            </div>
          </div>
        </article>
      </div>

      {/* Tablist */}
      <div role="tablist" aria-label="Result view tabs" className="flex items-center gap-8 border-b border-[#E2E8F0]">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "submission"}
          onClick={() => setActiveTab("submission")}
          className={cn(
            "flex cursor-pointer items-center gap-2 border-b-2 pb-3 text-sm font-medium transition-colors",
            activeTab === "submission"
              ? "border-[#3546CA] font-semibold text-[#3546CA]"
              : "border-transparent text-[#475569] hover:text-[#0F172A]",
          )}
        >
          <FileCode2 className="size-4" aria-hidden="true" />
          Your Submission
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "analysis"}
          onClick={() => setActiveTab("analysis")}
          className={cn(
            "flex cursor-pointer items-center gap-2 border-b-2 pb-3 text-sm font-medium transition-colors",
            activeTab === "analysis"
              ? "border-[#3546CA] font-semibold text-[#3546CA]"
              : "border-transparent text-[#475569] hover:text-[#0F172A]",
          )}
        >
          <ListChecks className="size-4" aria-hidden="true" />
          Question-wise Analysis
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "evaluation"}
          onClick={() => setActiveTab("evaluation")}
          className={cn(
            "flex cursor-pointer items-center gap-2 border-b-2 pb-3 text-sm font-medium transition-colors",
            activeTab === "evaluation"
              ? "border-[#3546CA] font-semibold text-[#3546CA]"
              : "border-transparent text-[#475569] hover:text-[#0F172A]",
          )}
        >
          <ShieldCheck className="size-4" aria-hidden="true" />
          Evaluation Details
        </button>
      </div>

          {/* Active Tab Panel */}
          {activeTab === "submission" && <YourSubmissionTab data={data} />}
          {activeTab === "analysis" && <QuestionWiseAnalysisTab data={data} />}
          {activeTab === "evaluation" && <EvaluationDetailsTab data={data} />}
        </div>

        <LeaderboardAside data={data} />
      </div>
    </div>
  );
}
