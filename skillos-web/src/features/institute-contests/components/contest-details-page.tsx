"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Code2,
  FileText,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { FaJava } from "react-icons/fa6";
import { SiCplusplus, SiGo, SiJavascript, SiPython, SiTypescript } from "react-icons/si";
import { DotPill } from "@/components/shared/status-pill";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ADMIN_CONTESTS_PATH, contestEditPath, contestMonitorPath } from "@/lib/routes";
import { useSession } from "@/lib/auth/use-session";
import { MenuType, PermissionType } from "@/services/types/enums";
import { useContestsBasePath } from "../hooks/use-contests-base-path";
import { getErrorMessage, isApiError } from "@/services/errors";
import { cn } from "@/lib/utils";
import { CONTEST_STATUS_META, useContestMonitorData } from "../data/queries";
import type { InstituteContest } from "../types/contest";

function formatIso(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function BoolBadge({ enabled, trueLabel = "Enabled", falseLabel = "Disabled" }: {
  enabled?: boolean;
  trueLabel?: string;
  falseLabel?: string;
}) {
  return (
    <DotPill
      tone={enabled ? "positive" : "neutral"}
      dot={false}
      label={enabled ? trueLabel : falseLabel}
      className="font-semibold"
    />
  );
}

export function ContestOverviewSections({
  contest,
  announcements,
}: {
  contest: InstituteContest;
  announcements: ReturnType<typeof useContestMonitorData>["announcements"];
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left 7 cols: Scope, Guidelines, Cohorts & Configured Problems */}
      <div className="flex flex-col gap-6 lg:col-span-7">
        <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center gap-3 border-b border-border/60 pb-3.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <BookOpen className="size-4" />
            </div>
            <h2 className="text-base font-bold text-foreground">Overview, Scope &amp; Guidelines</h2>
          </div>

          <div className="divide-y divide-border/60 text-sm">
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-xs font-medium text-muted-foreground">Visibility Scope</span>
              <span className="font-semibold capitalize text-foreground">{contest.scope || "private"}</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-xs font-medium text-muted-foreground">Linked Course</span>
              <span className="font-semibold text-foreground">{contest.linkedCourseLabel || "—"}</span>
            </div>
            <div className="flex items-start justify-between gap-4 py-3">
              <span className="shrink-0 pt-0.5 text-xs font-medium text-muted-foreground">
                Target Cohorts ({contest.batchDetail})
              </span>
              <div className="flex flex-wrap justify-end gap-1.5">
                {contest.cohorts && contest.cohorts.length > 0 ? (
                  contest.cohorts.map((c) => (
                    <span key={c.id} className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
                      <Users className="size-3" />
                      {c.name}
                    </span>
                  ))
                ) : (
                  <span className="font-medium text-foreground">{contest.cohortName}</span>
                )}
              </div>
            </div>
            <div className="flex items-start justify-between gap-4 py-3">
              <span className="shrink-0 pt-0.5 text-xs font-medium text-muted-foreground">Domains</span>
              <div className="flex flex-wrap justify-end gap-1.5">
                {contest.domains && contest.domains.length > 0 ? (
                  contest.domains.map((d) => (
                    <span key={d} className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
                      {d}
                    </span>
                  ))
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </div>
            </div>
            <div className="flex items-start justify-between gap-4 py-3">
              <span className="shrink-0 pt-0.5 text-xs font-medium text-muted-foreground">Environments</span>
              <div className="flex flex-wrap justify-end gap-1.5">
                {contest.environments && contest.environments.length > 0 ? (
                  contest.environments.map((env) => (
                    <span key={env} className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-foreground">
                      {env}
                    </span>
                  ))
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </div>
            </div>
            <div className="py-3">
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">Guidelines</p>
              <p className="whitespace-pre-line rounded-xl border border-border/70 bg-muted/25 p-3.5 text-xs leading-relaxed text-foreground">
                {contest.guidelines || "No guidelines provided."}
              </p>
            </div>
            <div className="pt-3">
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                Recent Announcements ({announcements.length})
              </p>
              {announcements.length > 0 ? (
                <div className="max-h-36 space-y-2 overflow-y-auto">
                  {announcements.map((a) => (
                    <div key={a.id} className="rounded-xl border border-border/70 bg-muted/25 p-3">
                      <p className="text-xs text-foreground">{a.message}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">{a.sentAt}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No announcements broadcast yet.</p>
              )}
            </div>
          </div>

          {/* Configured Problems inline list */}
          <div className="mt-5 border-t border-border/60 pt-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Code2 className="size-4 text-brand" />
                <h3 className="text-sm font-bold text-foreground">
                  Configured Problems ({contest.problems.length})
                </h3>
              </div>
              <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold tabular-nums text-brand">
                Total: {contest.totalPoints} pts
              </span>
            </div>

            {contest.problems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border/70 bg-muted/25 px-4 py-6 text-center text-sm text-muted-foreground">
                No problems configured for this contest.
              </p>
            ) : (
            <div className="divide-y divide-border/60 rounded-xl border border-border/70 bg-muted/25 px-4">
              {contest.problems.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-brand-soft px-2 py-0.5 font-mono text-xs font-semibold text-brand">
                        {p.code}
                      </span>
                      <span className="truncate text-sm font-semibold text-foreground">{p.title}</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {p.difficulty} • {p.testCasesCount} test cases ({p.hiddenCasesCount} hidden) • Solved: {p.solvedCount} • Attempts: {p.attemptsCount}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums text-brand">
                    {p.points} pts
                  </span>
                </div>
              ))}
            </div>
            )}
          </div>
        </section>
      </div>

      {/* Right 5 cols: Unified Schedule, Proctoring & Scoring Specification Sheet */}
      <div className="lg:col-span-5">
        <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center gap-3 border-b border-border/60 pb-3.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <ShieldCheck className="size-4" />
            </div>
            <h2 className="text-base font-bold text-foreground">Schedule, Proctoring &amp; Scoring</h2>
          </div>

          <div className="divide-y divide-border/60 text-xs">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">Start Time</span>
              <span className="font-semibold text-foreground">{formatIso(contest.startIso)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">End Time</span>
              <span className="font-semibold text-foreground">{formatIso(contest.endIso)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">Session Type</span>
              <span className="font-semibold capitalize text-foreground">{contest.sessionType || "timed"}</span>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">Flexible Start Window</span>
              <BoolBadge enabled={contest.flexibleStartWindow} trueLabel="Yes" falseLabel="No" />
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">Grace Period</span>
              <BoolBadge enabled={contest.gracePeriodEnabled} />
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">Fullscreen Enforcement</span>
              <BoolBadge enabled={contest.fullScreenEnforcement} />
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">Tab Switch Limit</span>
              <span className="font-semibold text-foreground">
                {contest.tabSwitchLimit > 0 ? `${contest.tabSwitchLimit} switches` : "Disabled"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">Clipboard Lock</span>
              <BoolBadge enabled={contest.disableClipboard} />
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">AI Plagiarism Scan</span>
              <BoolBadge enabled={contest.winnowingScan} />
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">Scoring Style / Model</span>
              <span className="font-semibold uppercase text-foreground">
                {contest.scoringStyle || "icpc"} ({contest.scoringModel})
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">Partial Credit</span>
              <BoolBadge enabled={contest.partialCreditEvaluation} />
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">Real-Time Leaderboard</span>
              <BoolBadge enabled={contest.realTimeLeaderboard ?? true} />
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">Freeze Leaderboard</span>
              <span className="font-semibold text-foreground">
                {contest.freezeLeaderboardMinutes > 0
                  ? `Last ${contest.freezeLeaderboardMinutes} mins`
                  : "No freeze"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">Anonymous Handles</span>
              <BoolBadge enabled={contest.anonymousHandles} trueLabel="Anonymous" falseLabel="Visible" />
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">Auto-Issue Certificate</span>
              <div className="flex items-center gap-2">
                <BoolBadge enabled={contest.autoIssueCertificate} />
                {contest.autoIssueCertificate && contest.completionBenchmark !== undefined && (
                  <span className="text-muted-foreground">({contest.completionBenchmark}%)</span>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-muted-foreground">Virtual Replay</span>
              <BoolBadge enabled={contest.virtualReplay} />
            </div>
            <div className="pt-3">
              <p className="mb-2 text-muted-foreground">Allowed Languages</p>
              <div className="flex flex-wrap gap-2">
                {contest.languages.map((lang) => {
                  const key = lang.toLowerCase();
                  const meta =
                    key.includes("python")
                      ? { icon: <SiPython className="size-3.5 text-lang-python" />, label: "Python" }
                      : key.includes("cpp") || key.includes("c++")
                        ? { icon: <SiCplusplus className="size-3.5 text-lang-cpp" />, label: "C++" }
                        : key.includes("java") && !key.includes("script")
                          ? { icon: <FaJava className="size-3.5 text-lang-java" />, label: "Java" }
                          : key === "go" || key.includes("golang")
                            ? { icon: <SiGo className="size-3.5 text-lang-go" />, label: "Go" }
                            : key.includes("typescript") || key === "ts"
                              ? { icon: <SiTypescript className="size-3.5 text-lang-ts" />, label: "TypeScript" }
                              : key.includes("javascript") || key === "js"
                                ? { icon: <SiJavascript className="size-3.5 rounded-[2px] bg-lang-js-bg text-lang-js" />, label: "JavaScript" }
                                : { icon: <Code2 className="size-3.5 text-brand" />, label: lang };
                  return (
                    <span
                      key={lang}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2.5 py-1 text-xs font-semibold text-foreground"
                    >
                      {meta.icon}
                      {meta.label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export function ContestStudentsRosterSection({
  enrolledStudents,
  isLoading = false,
  isError = false,
  error,
  onRetry,
}: {
  enrolledStudents: ReturnType<typeof useContestMonitorData>["enrolledStudents"];
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void;
}) {
  const [studentSearch, setStudentSearch] = useState("");

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return enrolledStudents;
    return enrolledStudents.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        s.cohortName.toLowerCase().includes(q),
    );
  }, [enrolledStudents, studentSearch]);

  return (
    <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <FileText className="size-4 text-brand" />
          <h2 className="text-sm font-bold text-foreground">
            Cohort Students & Invitations ({enrolledStudents.length})
          </h2>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={studentSearch}
            onChange={(e) => setStudentSearch(e.target.value)}
            placeholder="Search student, email, roll no..."
            className="h-9 rounded-xl pl-8.5 pr-8 text-xs"
          />
          {studentSearch && (
            <button
              type="button"
              onClick={() => setStudentSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted"
              aria-label="Clear student search"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-border/70 p-8 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-brand" />
          <span>Loading cohort students...</span>
        </div>
      ) : isError ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0 text-rose-600" />
            <span>{getErrorMessage(error, "Failed to load enrolled students.")}</span>
          </div>
          {onRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="h-7 gap-1.5 rounded-lg border-rose-300 bg-white px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
            >
              <RefreshCw className="size-3" />
              Retry
            </Button>
          )}
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
          No students found for the assigned cohorts.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="pb-2.5 pr-4 font-semibold">Student</th>
                <th className="pb-2.5 pr-4 font-semibold">Roll No</th>
                <th className="pb-2.5 pr-4 font-semibold">Cohort</th>
                <th className="pb-2.5 pr-4 font-semibold">Account Status</th>
                <th className="pb-2.5 font-semibold">Contest Check-In</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredStudents.map((s) => (
                <tr key={s.id} className="hover:bg-muted/20">
                  <td className="py-2.5 pr-4">
                    <p className="font-semibold text-foreground">{s.fullName}</p>
                    <p className="text-[11px] text-muted-foreground">{s.email}</p>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-foreground">{s.rollNumber}</td>
                  <td className="py-2.5 pr-4 text-foreground">{s.cohortName}</td>
                  <td className="py-2.5 pr-4">
                    <DotPill
                      tone={s.status === "Active" ? "positive" : "warning"}
                      dot={false}
                      label={s.status}
                      className="py-0.5"
                    />
                  </td>
                  <td className="py-2.5">
                    {s.hasCheckedIn ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="size-3.5" />
                        Checked In
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Not checked in</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function ContestDetailsPage({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const contestId = searchParams.get("contestId") ?? undefined;
  const contestsBasePath = useContestsBasePath();
  const { can } = useSession();
  const canEditContest = can(MenuType.InstituteContests, PermissionType.Edit);
  const consoleLabel = contestsBasePath === ADMIN_CONTESTS_PATH ? "Contests" : "Institute Contests";
  const {
    contest,
    enrolledStudents,
    announcements,
    isLoading: isContestLoading,
    isError: isContestError,
    error: contestError,
    refetch: refetchContest,
  } = useContestMonitorData(slug, contestId);
  const isMonitorLoading = isContestLoading;
  const isMonitorError = isContestError;
  const monitorError = contestError;
  const refetchMonitor = refetchContest;

  if (isContestLoading) {
    return (
      <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-12 text-center shadow-xs">
        <Loader2 className="size-8 animate-spin text-brand" />
        <p className="mt-3 text-sm font-medium text-muted-foreground">
          Loading contest details...
        </p>
      </div>
    );
  }

  const isNotFound = !isContestError || (isApiError(contestError) && contestError.status === 404);
  if (isContestError && !isNotFound) {
    return (
      <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/60 p-12 text-center shadow-xs">
        <AlertTriangle className="size-10 text-rose-600" />
        <h2 className="mt-3 text-lg font-semibold text-foreground">Failed to load contest</h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          {getErrorMessage(contestError, "Could not load contest details. Please try again.")}
        </p>
        <div className="mt-4 flex items-center gap-2.5">
          <Button
            type="button"
            onClick={() => refetchContest()}
            className="gap-1.5 rounded-xl bg-brand text-white hover:bg-brand/90 cursor-pointer"
          >
            <RefreshCw className="size-3.5" />
            Retry
          </Button>
          <Link
            href={contestsBasePath}
            className={cn(buttonVariants({ variant: "outline" }), "rounded-xl")}
          >
            Back to Contests
          </Link>
        </div>
      </div>
    );
  }

  if (!contest) {
    return (
      <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-12 text-center shadow-xs">
        <Award className="size-10 text-brand" />
        <h2 className="mt-3 text-lg font-semibold text-foreground">Contest not found</h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          No contest matched slug &ldquo;{slug}&rdquo;. Return to the catalog to select a contest.
        </p>
        <Link
          href={contestsBasePath}
          className={cn(buttonVariants({ variant: "default" }), "mt-4 rounded-xl bg-brand text-white hover:bg-brand/90")}
        >
          Back to Contests
        </Link>
      </div>
    );
  }

  const statusMeta = CONTEST_STATUS_META[contest.status];

  return (
    <div className="flex flex-col gap-5 pt-2 pb-10">
      {/* Breadcrumb & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={contestsBasePath}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-brand"
        >
          <ArrowLeft className="size-3.5" />
          {consoleLabel} / {contest.code} / Full Details
        </Link>

        <div className="flex items-center gap-2">
          {canEditContest &&
            (contest.status === "draft" || contest.status === "upcoming" ? (
              <Link
                href={contestEditPath(contestsBasePath, contest.slug, contest.id)}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "h-9 gap-1.5 rounded-lg text-xs font-semibold cursor-pointer",
                )}
              >
                <Pencil className="size-3.5" />
                Edit Contest
              </Link>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled
                title="Only draft or upcoming contests can be edited"
                className="h-9 gap-1.5 rounded-lg text-xs font-semibold cursor-not-allowed opacity-50"
              >
                <Pencil className="size-3.5" />
                Edit Contest
              </Button>
            ))}
          <Link
            href={contestMonitorPath(contestsBasePath, contest.slug, contest.id)}
            className={cn(
              buttonVariants({ variant: "default", size: "sm" }),
              "h-9 gap-1.5 rounded-lg bg-brand text-xs font-semibold text-white hover:bg-brand/90 cursor-pointer",
            )}
          >
            <Activity className="size-3.5" />
            Open Live Monitor
          </Link>
        </div>
      </div>

      {/* Header Summary Card */}
      <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {contest.title}
              </h1>
              <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                {contest.code}
              </span>
              <DotPill tone={statusMeta.tone} dot={false} label={statusMeta.label} />
            </div>
            {contest.subtitle && (
              <p className="text-sm text-muted-foreground">{contest.subtitle}</p>
            )}
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted-foreground">
              <span>Slug: <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">{contest.slug}</code></span>
              <span>•</span>
              <span>Category: <strong className="text-foreground">{contest.categoryLabel}</strong></span>
              {contest.competencyTier && (
                <>
                  <span>•</span>
                  <span>Tier: <strong className="text-foreground">{contest.competencyTier}</strong></span>
                </>
              )}
              {contest.seriesName && (
                <>
                  <span>•</span>
                  <span>Series: <strong className="text-foreground">{contest.seriesName}</strong></span>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 text-center">
              <p className="text-[11px] font-medium text-muted-foreground">Enrolled</p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">{contest.enrolledCount}</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 text-center">
              <p className="text-[11px] font-medium text-muted-foreground">Problems</p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">{contest.problemsCount}</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 text-center">
              <p className="text-[11px] font-medium text-muted-foreground">Total Points</p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">{contest.totalPoints}</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 text-center">
              <p className="text-[11px] font-medium text-muted-foreground">Duration</p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">{contest.durationMinutes}m</p>
            </div>
          </div>
        </div>
      </section>

      <ContestOverviewSections contest={contest} announcements={announcements} />
      <ContestStudentsRosterSection
        enrolledStudents={enrolledStudents}
        isLoading={isMonitorLoading}
        isError={isMonitorError}
        error={monitorError}
        onRetry={refetchMonitor}
      />
    </div>
  );
}
