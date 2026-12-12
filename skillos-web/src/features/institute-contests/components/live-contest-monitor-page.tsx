"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Flag,
  Loader2,
  Megaphone,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Square,
  Timer,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { DataTable, type ColumnDef } from "@/components/ui/data-table";
import { DotPill } from "@/components/shared/status-pill";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ADMIN_CONTESTS_PATH, contestDetailsPath } from "@/lib/routes";
import { useContestsBasePath } from "../hooks/use-contests-base-path";
import { cn } from "@/lib/utils";
import {
  CONTEST_STATUS_META,
  useContestMonitorData,
} from "../data/queries";
import { ContestPreviewBanner } from "./contest-preview-banner";
import { ContestOverviewSections, ContestStudentsRosterSection } from "./contest-details-page";
import { getErrorMessage, isApiError } from "@/services/errors";
import { useSession } from "@/lib/auth/use-session";
import { MenuType, PermissionType } from "@/services/types/enums";
import {
  useContestSubmissionSource,
  useCreateContestAnnouncementMutation,
  useEvaluateContestSubmissionMutation,
  useExtendContestDurationMutation,
  useInstituteContestBySlug,
  useResolveContestIntegrityAlertMutation,
  useUpdateContestStatusMutation,
} from "../hooks/use-institute-contests";
import type {
  ContestEvaluatedVerdict,
  ContestLeaderboardRow,
  ContestSubmissionRow,
  ProblemCellScore,
} from "../types/contest";

type WorkspaceTab = "leaderboard" | "submissions" | "analytics" | "integrity" | "students" | "details";

function formatClockMinutes(totalMinutes: number): string {
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:00`;
}

function ProblemMatrixBadge({ cell }: { cell: ProblemCellScore }) {
  if (cell.verdict === "none") {
    return <span className="text-xs text-muted-foreground/60">—</span>;
  }

  const toneClass =
    cell.verdict === "ac"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300"
      : cell.verdict === "partial"
        ? "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300"
        : cell.verdict === "pending"
          ? "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900/40 dark:text-slate-300"
          : "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300";

  const subText =
    cell.verdict === "pending"
      ? `Pending (${cell.attempts})`
      : cell.verdict === "tle"
        ? `TLE (${cell.attempts})`
        : cell.verdict === "wa"
          ? `${cell.attempts} WA`
          : `${cell.minutesElapsed ?? 0}m • ${cell.attempts} ${cell.attempts === 1 ? "try" : "tries"}`;

  return (
    <div
      className={cn(
        "inline-flex min-w-[82px] flex-col items-center rounded-lg border px-2 py-1 text-center tabular-nums",
        toneClass,
      )}
    >
      <span className="text-[11px] font-bold">
        {cell.verdict === "pending" ? "Pending" : `${cell.points ?? 0} pts`}
      </span>
      <span className="text-[10px] opacity-85">{subText}</span>
    </div>
  );
}

export function LiveContestMonitorPage({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const contestId = searchParams.get("contestId") ?? undefined;
  const contestsBasePath = useContestsBasePath();
  const consoleLabel = contestsBasePath === ADMIN_CONTESTS_PATH ? "Contests" : "Institute Contests";
  const { can } = useSession();
  const canEditContest = can(MenuType.InstituteContests, PermissionType.Edit);
  const {
    contest,
    isLoading: isContestLoading,
    isError: isContestError,
    error: contestError,
    refetch: refetchContest,
  } = useInstituteContestBySlug(slug, contestId);
  const {
    leaderboardRows,
    submissions,
    initialAlerts: alerts,
    announcements,
    enrolledStudents,
    isLoading: isMonitorLoading,
    isError: isMonitorError,
    error: monitorError,
    refetch: refetchMonitor,
  } = useContestMonitorData(slug, contestId);
  const updateStatusMutation = useUpdateContestStatusMutation();
  const extendDurationMutation = useExtendContestDurationMutation();
  const resolveAlertMutation = useResolveContestIntegrityAlertMutation();
  const createAnnouncementMutation = useCreateContestAnnouncementMutation();
  const evaluateSubmissionMutation = useEvaluateContestSubmissionMutation();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("leaderboard");
  const [search, setSearch] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [announcementOpen, setAnnouncementOpen] = useState(false);
  const [announcementText, setAnnouncementText] = useState("");
  const [evalTarget, setEvalTarget] = useState<ContestSubmissionRow | null>(null);
  const [evalVerdict, setEvalVerdict] = useState<"" | ContestEvaluatedVerdict>("");
  const [evalScore, setEvalScore] = useState("100");
  const [evalRuntimeMs, setEvalRuntimeMs] = useState("42");
  const {
    data: evalSourceCode,
    isLoading: isSourceLoading,
    isError: isSourceError,
    error: sourceError,
    refetch: refetchSource,
  } = useContestSubmissionSource(slug, evalTarget?.id, contestId ?? contest?.id);
  const [endConfirmOpen, setEndConfirmOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    if (contest?.status !== "live") return;
    const sync = () => setNowMs(Date.now());
    const timeoutId = window.setTimeout(sync, 0);
    const intervalId = window.setInterval(sync, 1000);
    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, [contest?.status]);

  const unresolvedAlertsCount = useMemo(
    () => alerts.filter((a) => !a.resolved).length,
    [alerts],
  );

  const filteredLeaderboard = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leaderboardRows.filter((row) => {
      if (flaggedOnly && row.tabSwitches === 0) return false;
      if (q) {
        const matches =
          row.studentName.toLowerCase().includes(q) ||
          row.rollNumber.toLowerCase().includes(q) ||
          row.section.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [leaderboardRows, search, flaggedOnly]);

  const leaderboardColumns: ColumnDef<ContestLeaderboardRow>[] = useMemo(() => {
    const problemHeaders = contest?.problems ?? [];
    const baseCols: ColumnDef<ContestLeaderboardRow>[] = [
      {
        accessorKey: "rank",
        header: "Rank",
        meta: { label: "Rank" },
        cell: ({ row }) => {
          const rank = row.original.rank;
          const medalStyle =
            rank === 1
              ? "bg-amber-100 text-amber-800 border-amber-300"
              : rank === 2
                ? "bg-slate-200 text-slate-700 border-slate-300"
                : rank === 3
                  ? "bg-orange-100 text-orange-800 border-orange-300"
                  : "bg-slate-50 text-muted-foreground border-border";
          return (
            <div className="flex items-center justify-start">
              <span
                className={cn(
                  "inline-flex size-7 items-center justify-center rounded-full border font-mono text-xs font-bold tabular-nums",
                  medalStyle,
                )}
              >
                {rank}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "studentName",
        header: "Student / Roll No",
        meta: { label: "Student" },
        cell: ({ row }) => {
          const student = row.original;
          return (
            <div className="flex min-w-[185px] items-center gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-bold text-brand">
                {student.initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {student.studentName}
                </p>
                <p className="font-mono text-[11px] text-muted-foreground">
                  {student.rollNumber} • {student.section}
                </p>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "totalScore",
        header: "Score / Time",
        meta: { label: "Score" },
        cell: ({ row }) => {
          const s = row.original;
          return (
            <div className="whitespace-nowrap">
              <p className="font-mono text-sm font-bold tabular-nums text-foreground">
                {s.totalScore}
                <span className="text-xs font-normal text-muted-foreground"> / {s.maxScore}</span>
              </p>
              <p className="font-mono text-[11px] text-muted-foreground">{s.penaltyTime}</p>
            </div>
          );
        },
      },
    ];

    const problemCols: ColumnDef<ContestLeaderboardRow>[] = problemHeaders.map((problem, idx) => {
      const code = problem.code || `P${idx + 1}`;
      return {
        id: `problem-${code}`,
        header: () => (
          <div className="text-left">
            <div>{code}</div>
            <div className="text-[10px] font-normal text-muted-foreground">
              {problem.points} PTS
            </div>
          </div>
        ),
        meta: { label: code },
        cell: ({ row }) => {
          const cell =
            row.original.problemCells.find((c) => c.problemCode === code) ??
            row.original.problemCells[idx] ?? {
              problemCode: code,
              points: null,
              maxPoints: problem.points,
              attempts: 0,
              verdict: "none" as const,
            };
          return (
            <div className="flex justify-start">
              <ProblemMatrixBadge cell={cell} />
            </div>
          );
        },
      };
    });

    const trailingCols: ColumnDef<ContestLeaderboardRow>[] = [
      {
        id: "integrity",
        accessorFn: (row) => row.integrityNote,
        header: "Integrity",
        meta: { label: "Integrity" },
        cell: ({ row }) => {
          const s = row.original;
          return s.tabSwitches === 0 ? (
            <DotPill tone="positive" label="Clean" className="py-0.5 whitespace-nowrap" />
          ) : (
            <DotPill
              tone={s.tabSwitches >= 3 ? "destructive" : "warning"}
              label={s.integrityNote}
              className="py-0.5 whitespace-nowrap"
            />
          );
        },
      },
    ];

    return [...baseCols, ...problemCols, ...trailingCols];
  }, [contest?.problems]);

  const submissionColumns: ColumnDef<ContestSubmissionRow>[] = useMemo(
    () => [
      {
        accessorKey: "submittedAt",
        header: "Time",
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground whitespace-nowrap">
            {row.original.submittedAt}
          </span>
        ),
      },
      {
        accessorKey: "studentName",
        header: "Student",
        cell: ({ row }) => (
          <div>
            <p className="text-sm font-semibold text-foreground">{row.original.studentName}</p>
            <p className="font-mono text-[11px] text-muted-foreground">{row.original.rollNumber}</p>
          </div>
        ),
      },
      {
        accessorKey: "problemTitle",
        header: "Problem",
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
              {row.original.problemCode}
            </span>
            <span className="text-xs font-medium text-foreground">{row.original.problemTitle}</span>
          </div>
        ),
      },
      {
        accessorKey: "language",
        header: "Language",
        cell: ({ row }) => (
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
            {row.original.language}
          </span>
        ),
      },
      {
        accessorKey: "verdict",
        header: "Verdict",
        cell: ({ row }) => {
          const v = row.original.verdict;
          const tone =
            v === "Accepted"
              ? "positive"
              : v === "Partial" || v === "Pending"
                ? "warning"
                : "destructive";
          return <DotPill tone={tone} label={`${v} (${row.original.score} pts)`} className="py-0.5" />;
        },
      },
      {
        accessorKey: "runtimeMs",
        header: "Runtime",
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {row.original.runtimeMs} ms
          </span>
        ),
      },
      ...(canEditContest
        ? [
            {
              id: "actions",
              header: "Judge",
              cell: ({ row }) => (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 rounded-md px-2.5 text-xs font-semibold cursor-pointer"
                  onClick={() => {
                    const s = row.original;
                    setEvalTarget(s);
                    setEvalVerdict(s.verdict === "Pending" ? "" : s.verdict);
                    setEvalScore(String(s.score));
                    setEvalRuntimeMs(String(s.runtimeMs || 42));
                  }}
                >
                  {row.original.verdict === "Pending" ? "Evaluate" : "Re-grade"}
                </Button>
              ),
            } satisfies ColumnDef<ContestSubmissionRow>,
          ]
        : []),
    ],
    [canEditContest],
  );

  if (isContestLoading) {
    return (
      <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-12 text-center shadow-xs">
        <Loader2 className="size-8 animate-spin text-brand" />
        <p className="mt-3 text-sm font-medium text-muted-foreground">
          Loading contest monitor...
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
        <TrophyPlaceholder />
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
  const participationPct =
    contest.enrolledCount > 0
      ? Math.min(100, Math.round((contest.activeCount / contest.enrolledCount) * 100))
      : 0;

  const toggleAlertResolved = async (alertId: string) => {
    try {
      await resolveAlertMutation.mutateAsync({ slug, alertId, contestId: contestId ?? contest.id });
      toast.success("Integrity alert updated");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update integrity alert."));
    }
  };

  const handleBroadcastAnnouncement = async () => {
    const message = announcementText.trim();
    if (!message) {
      toast.error("Write an announcement message first.");
      return;
    }
    try {
      await createAnnouncementMutation.mutateAsync({ slug, message, contestId: contestId ?? contest.id });
      toast.success(`Announcement sent for ${contest.title}.`);
      setAnnouncementText("");
      setAnnouncementOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to send announcement."));
    }
  };

  return (
    <div className="flex flex-col gap-5 pt-2">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={contestsBasePath}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-brand"
        >
          <ArrowLeft className="size-3.5" />
          {consoleLabel} / {contest.code} / Live Monitor
        </Link>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
          <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          Proctoring Engine Online (Preview)
        </span>
      </div>

      <ContestPreviewBanner />

      {/* Hero Monitor Header Card */}
      <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {contest.title}
              </h1>
              <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                {contest.code}
              </span>
              <DotPill tone={statusMeta.tone} label={statusMeta.label} />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
              <span className="rounded-full bg-brand/10 px-2.5 py-0.5 font-semibold text-brand">
                {contest.cohortName}
              </span>
              <span className="inline-flex items-center gap-1 font-mono font-semibold text-foreground">
                <Timer className="size-3.5 text-brand" />
                {(() => {
                  if (contest.status === "live" && nowMs !== null) {
                    const startMs = Date.parse(contest.startIso);
                    const explicitEndMs = contest.endIso ? Date.parse(contest.endIso) : NaN;
                    const fixedEndMs = Number.isFinite(startMs)
                      ? startMs + contest.durationMinutes * 60_000
                      : NaN;
                    const endMs = contest.flexibleStartWindow
                      ? explicitEndMs
                      : Number.isFinite(explicitEndMs) && Number.isFinite(fixedEndMs)
                        ? Math.min(explicitEndMs, fixedEndMs)
                        : fixedEndMs;
                    const diffSec = Number.isFinite(endMs)
                      ? Math.max(0, Math.floor((endMs - nowMs) / 1000))
                      : 0;
                    if (diffSec > 0) {
                      const hrs = Math.floor(diffSec / 3600);
                      const mins = Math.floor((diffSec % 3600) / 60);
                      const secs = diffSec % 60;
                      const pad = (n: number) => String(n).padStart(2, "0");
                      return contest.flexibleStartWindow
                        ? `${pad(hrs)}:${pad(mins)}:${pad(secs)} window left`
                        : `${pad(hrs)}:${pad(mins)}:${pad(secs)} remaining`;
                    }
                    if (contest.flexibleStartWindow) {
                      return `Flexible (${formatClockMinutes(contest.durationMinutes)})`;
                    }
                  }
                  return `${formatClockMinutes(contest.durationMinutes)} duration`;
                })()}
              </span>
              <span>•</span>
              <span>{contest.scheduleSummary}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canEditContest && contest.status !== "ended" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 rounded-md! text-xs font-semibold cursor-pointer"
                onClick={() => {
                  void extendDurationMutation
                    .mutateAsync({ slug: contest.slug, extraMinutes: 15, contestId: contest.id })
                    .then(() => toast.success(`Extended ${contest.code} by +15 minutes.`))
                    .catch((err) => toast.error(getErrorMessage(err, "Failed to extend contest.")));
                }}
              >
                <Plus className="size-3.5" />
                15m Extend
              </Button>
            )}

            <Link
              href={contestDetailsPath(contestsBasePath, contest.slug, contest.id)}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "h-9 gap-1.5 rounded-md! text-xs font-semibold cursor-pointer",
              )}
            >
              <FileText className="size-3.5" />
              Details &amp; Roster
            </Link>

            {canEditContest && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 rounded-md! text-xs font-semibold text-brand border-brand/30 bg-brand/5 hover:bg-brand/10 cursor-pointer"
                onClick={() =>
                  toast.info("Announcement isn't available yet.", {
                    description: "It's on the way.",
                  })
                }
              >
                <Megaphone className="size-3.5" />
                Announcement
              </Button>
            )}

            {canEditContest &&
              (contest.status === "live" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5 rounded-md! border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                  onClick={() => setEndConfirmOpen(true)}
                >
                  <Square className="size-3 fill-current" />
                  End Contest
                </Button>
              ) : contest.status === "upcoming" || contest.status === "draft" ? (
                <Button
                  type="button"
                  size="sm"
                  className="h-9 gap-1.5 rounded-md! bg-brand text-xs font-semibold text-white hover:bg-brand/90 cursor-pointer"
                  onClick={() => {
                    void updateStatusMutation
                      .mutateAsync({ slug: contest.slug, status: "live", contestId: contest.id })
                      .then(() => toast.success(`${contest.code} is now live.`))
                      .catch((err) => toast.error(getErrorMessage(err, "Failed to start contest.")));
                  }}
                >
                  <Play className="size-3.5" />
                  Start Contest
                </Button>
              ) : (
                <span className="inline-flex h-9 items-center rounded-md border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-800">
                  Results
                </span>
              ))}
          </div>
        </div>
      </section>

      {/* 4 Telemetry Strip Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Active Participants</span>
            <Users className="size-4 text-brand" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tabular-nums text-foreground">
            {contest.activeCount}{" "}
            <span className="text-sm font-medium text-muted-foreground">
              / {contest.enrolledCount}
            </span>
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-brand transition-all"
              style={{ width: `${participationPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">{participationPct}% checked in</p>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Total Submissions</span>
            <Activity className="size-4 text-blue-600" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tabular-nums text-foreground">
            {contest.submissionsCount}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">Live judging queue healthy</p>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Avg Acceptance</span>
            <CheckCircle2 className="size-4 text-emerald-600" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tabular-nums text-foreground">
            {contest.acceptanceRate.toFixed(1)}%
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Across {contest.problemsCount} active problems
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab("integrity")}
          className="rounded-2xl border border-border/80 bg-card p-5 text-left shadow-2xs transition-colors hover:border-amber-300 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Integrity Alerts</span>
            <ShieldAlert className="size-4 text-amber-600" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tabular-nums text-amber-600">
            {unresolvedAlertsCount} Flagged
          </p>
          <p className="mt-2 text-xs font-medium text-brand">Click to review incidents →</p>
        </button>
      </div>

      {/* Workspace Tabs */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border">
        <Tabs
          value={activeTab}
          onValueChange={(val) => setActiveTab(val as WorkspaceTab)}
          className="min-w-0 flex-1"
        >
          <TabsList
            variant="line"
            aria-label="Contest monitor views"
            className="h-auto w-full justify-start gap-5 overflow-x-auto rounded-none bg-transparent p-0 sm:gap-7"
          >
            {(
              [
                { id: "leaderboard", label: "Live Leaderboard", icon: Award },
                {
                  id: "submissions",
                  label: `Submissions (${submissions.length})`,
                  icon: Clock,
                },
                {
                  id: "analytics",
                  label: `Problems (${contest.problems.length})`,
                  icon: BarChart3,
                },
                {
                  id: "integrity",
                  label: `Integrity (${unresolvedAlertsCount})`,
                  icon: ShieldCheck,
                },
                {
                  id: "students",
                  label: `Students (${enrolledStudents.length})`,
                  icon: Users,
                },
                {
                  id: "details",
                  label: "Contest Info",
                  icon: FileText,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="flex-none gap-1.5 rounded-none border-0 border-b-2 border-transparent bg-transparent px-1 pb-2.5 pt-1.5 text-xs sm:text-sm font-medium text-muted-foreground shadow-none after:hidden hover:text-foreground data-active:border-brand data-active:bg-transparent data-active:font-semibold data-active:text-brand cursor-pointer"
                >
                  <Icon className="size-4" />
                  {tab.label}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>

        <span className="pb-2.5 text-xs font-medium text-muted-foreground shrink-0">
          Max: {contest.totalPoints} pts • {contest.scoringModel.toUpperCase()} Scoring
        </span>
      </div>

      {isMonitorError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3 text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0 text-rose-600" />
            <span>
              {getErrorMessage(monitorError, "Failed to load live monitor data. Displayed counts may be stale.")}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetchMonitor()}
            className="h-7 gap-1.5 rounded-lg border-rose-300 bg-white px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
          >
            <RefreshCw className="size-3" />
            Retry
          </Button>
        </div>
      )}

      {/* Active Tab Content */}
      {activeTab === "leaderboard" && (
        <DataTable
          columns={leaderboardColumns}
          data={filteredLeaderboard}
          getRowId={(row) => row.id}
          showToolbar={true}
          showToolbarSearch={false}
          showFilterIndicator={false}
          showPagination={false}
          enableColumnPinning={false}
          enableExport={true}
          exportVisibleOnly={true}
          exportFilename={`${contest.slug}-leaderboard.csv`}
          toolbarActions={
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search student name or roll no..."
                  className="h-9 rounded-xl bg-background pl-8.5 pr-8 text-xs sm:text-sm"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted"
                    aria-label="Clear student search"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <label className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground cursor-pointer">
                <Switch
                  size="sm"
                  checked={flaggedOnly}
                  onCheckedChange={setFlaggedOnly}
                />
                <span>Flagged Only</span>
              </label>
            </div>
          }
          className="rounded-2xl border-border/80 shadow-xs [&_th]:!px-4 [&_td]:!px-4 [&_td]:!py-3 [&_th]:!h-11 [&_th]:!text-[11px] [&_th]:!font-semibold [&_th]:!uppercase [&_th]:!tracking-wider [&_th]:!text-muted-foreground"
          headerClassName="bg-slate-50/90 dark:bg-muted/40 [&_th]:!bg-transparent"
          emptyStateEntityName="participants"
          emptyStateHeading="No matching participants"
          emptyStateDescription="Adjust your search filter or turn off Flagged Only."
        />
      )}

      {activeTab === "submissions" && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900">
            <span>
              Learner submissions are saved as <span className="font-semibold">Pending</span> for manual organizer review. Use <span className="font-semibold">Evaluate</span> on any row to apply a verdict, score, and runtime.
            </span>
          </div>
          <DataTable
          columns={submissionColumns}
          data={submissions}
          getRowId={(row) => row.id}
          showToolbar={true}
          showToolbarSearch={true}
          searchPlaceholder="Filter submissions by student or problem..."
          showFilterIndicator={false}
          showPagination={false}
          enableColumnPinning={false}
          enableExport={true}
          exportFilename={`${contest.slug}-submissions.csv`}
          className="rounded-2xl border-border/80 shadow-xs [&_th]:!px-4 [&_td]:!px-4 [&_td]:!py-3 [&_th]:!h-11 [&_th]:!text-[11px] [&_th]:!font-semibold [&_th]:!uppercase [&_th]:!tracking-wider [&_th]:!text-muted-foreground"
          headerClassName="bg-slate-50/90 dark:bg-muted/40 [&_th]:!bg-transparent"
        />
        </div>
      )}

      {activeTab === "analytics" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {contest.problems.map((problem) => {
            const solveRate =
              problem.attemptsCount > 0
                ? Math.round((problem.solvedCount / problem.attemptsCount) * 100)
                : 0;
            return (
              <div
                key={problem.id}
                className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                        {problem.code}
                      </span>
                      <span className="text-xs font-semibold text-brand">{problem.points} PTS</span>
                      <span className="text-xs text-muted-foreground">• {problem.difficulty}</span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-foreground">
                      {problem.title}
                    </h3>
                  </div>
                  <span className="font-mono text-sm font-bold tabular-nums text-foreground">
                    {solveRate}% AC
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${solveRate}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {problem.solvedCount} solved / {problem.attemptsCount} attempted
                  </span>
                  <span>
                    {problem.testCasesCount} cases ({problem.hiddenCasesCount} hidden)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === "integrity" && (
        <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3.5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Proctoring &amp; Integrity Event Log
              </h2>
              <p className="text-xs text-muted-foreground">
                Review window-focus transitions, clipboard events, and similarity flags.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 rounded-lg text-xs font-semibold cursor-pointer"
              onClick={() => toast.info("Plagiarism report exported.")}
            >
              <Download className="size-3.5" />
              Export Audit Log
            </Button>
          </div>

          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={cn(
                "flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4",
                alert.resolved
                  ? "border-border/70 bg-muted/20 opacity-75"
                  : alert.severity === "high"
                    ? "border-rose-200 bg-rose-50/40"
                    : "border-amber-200 bg-amber-50/40",
              )}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div
                  className={cn(
                    "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                    alert.severity === "high"
                      ? "bg-rose-100 text-rose-600"
                      : "bg-amber-100 text-amber-600",
                  )}
                >
                  {alert.severity === "high" ? (
                    <Flag className="size-4" />
                  ) : (
                    <AlertTriangle className="size-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {alert.studentName}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {alert.rollNumber}
                    </span>
                    <span className="text-xs text-muted-foreground">• {alert.detectedAt}</span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-foreground">{alert.signal}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{alert.detail}</p>
                </div>
              </div>

              {canEditContest ? (
                <Button
                  type="button"
                  variant={alert.resolved ? "ghost" : "outline"}
                  size="sm"
                  className="h-8 rounded-lg text-xs font-semibold cursor-pointer"
                  onClick={() => toggleAlertResolved(alert.id)}
                >
                  {alert.resolved ? "Reviewed" : "Mark Reviewed"}
                </Button>
              ) : (
                <span className="rounded-lg border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  {alert.resolved ? "Reviewed" : "Pending Review"}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === "students" && (
        <ContestStudentsRosterSection
          enrolledStudents={enrolledStudents}
          isLoading={isMonitorLoading}
          isError={isMonitorError}
          error={monitorError}
          onRetry={refetchMonitor}
        />
      )}

      {activeTab === "details" && (
        <ContestOverviewSections contest={contest} announcements={announcements} />
      )}

      {/* Announcement Dialog */}
      <Dialog open={announcementOpen} onOpenChange={setAnnouncementOpen}>
        <DialogContent className="sm:max-w-[440px] rounded-[24px] border border-border bg-white p-6 shadow-[0px_0px_0px_1px_rgba(226,232,240,0.8),0px_20px_40px_-15px_rgba(67,56,202,0.12)]">
          <DialogHeader className="gap-1.5 border-b border-border pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand">
                <Send className="size-4" />
              </div>
              <DialogTitle className="text-[15px] font-bold text-foreground">
                Broadcast Announcement
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              Send a live banner notification to all {contest.enrolledCount} participants in{" "}
              {contest.code}.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
            rows={4}
            placeholder="e.g., Clarification on P2: Edge weights are strictly positive integers."
            className="rounded-[12px] border-border bg-muted/30 text-xs"
          />
          <DialogFooter className="gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAnnouncementOpen(false)}
              className="h-9 rounded-lg border-border bg-muted/30 px-4 text-xs font-semibold text-foreground hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleBroadcastAnnouncement}
              className="h-9 gap-1.5 rounded-lg bg-brand px-4 text-xs font-bold text-white shadow-[0px_4px_6px_-1px_rgba(79,70,229,0.2)] hover:bg-brand-hover cursor-pointer"
            >
              <Send className="size-3.5" />
              Send Broadcast
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Evaluate Submission Dialog */}
      <Dialog open={Boolean(evalTarget)} onOpenChange={(open) => !open && setEvalTarget(null)}>
        <DialogContent className="sm:max-w-[520px] rounded-[24px] border border-border bg-white p-6">
          <DialogHeader className="gap-1 border-b border-border pb-3">
            <DialogTitle className="text-[15px] font-bold text-foreground">
              Evaluate Submission — {evalTarget?.problemCode} ({evalTarget?.studentName})
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Review submitted {evalTarget?.language} code and apply the authoritative verdict.
            </DialogDescription>
          </DialogHeader>

          {isSourceLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-muted/30 p-4 text-xs text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-brand" />
              <span>Loading submitted code...</span>
            </div>
          ) : isSourceError ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-800">
              <div className="flex items-center gap-2">
                <AlertTriangle className="size-4 shrink-0 text-rose-600" />
                <span>{getErrorMessage(sourceError, "Failed to load submitted source code.")}</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => refetchSource()}
                className="h-7 gap-1 rounded-lg border-rose-300 bg-white px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
              >
                <RefreshCw className="size-3" />
                Retry
              </Button>
            </div>
          ) : evalSourceCode ? (
            <pre className="max-h-44 overflow-auto rounded-xl border border-border bg-slate-950 p-3 font-mono text-xs text-slate-100">
              {evalSourceCode}
            </pre>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-foreground">Verdict</label>
              <select
                value={evalVerdict}
                onChange={(e) =>
                  setEvalVerdict(e.target.value as "" | ContestEvaluatedVerdict)
                }
                className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs"
              >
                <option value="" disabled>
                  Select verdict...
                </option>
                <option value="Accepted">Accepted</option>
                <option value="Partial">Partial</option>
                <option value="Wrong Answer">Wrong Answer</option>
                <option value="Time Limit Exceeded">Time Limit Exceeded</option>
                <option value="Memory Limit Exceeded">Memory Limit Exceeded</option>
                <option value="Compilation Error">Compilation Error</option>
                <option value="Runtime Error">Runtime Error</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-foreground">Score (Partial)</label>
              <Input
                type="number"
                min={0}
                value={evalScore}
                onChange={(e) => setEvalScore(e.target.value)}
                disabled={evalVerdict !== "Partial"}
                className="h-9 rounded-lg text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-foreground">Runtime (ms)</label>
              <Input
                type="number"
                min={0}
                value={evalRuntimeMs}
                onChange={(e) => setEvalRuntimeMs(e.target.value)}
                className="h-9 rounded-lg text-xs"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEvalTarget(null)}
              className="h-9 rounded-lg text-xs font-semibold cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!evalVerdict || evaluateSubmissionMutation.isPending}
              onClick={async () => {
                if (!evalTarget || !evalVerdict) return;
                try {
                  await evaluateSubmissionMutation.mutateAsync({
                    slug,
                    submissionId: evalTarget.id,
                    verdict: evalVerdict,
                    score: Number(evalScore) || 0,
                    runtimeMs: Number(evalRuntimeMs) || 0,
                    contestId: contestId ?? contest.id,
                  });
                  toast.success("Submission evaluated and leaderboard updated.");
                  setEvalTarget(null);
                } catch (err) {
                  toast.error(getErrorMessage(err, "Failed to evaluate submission."));
                }
              }}
              className="h-9 rounded-lg bg-brand px-4 text-xs font-bold text-white hover:bg-brand/90 cursor-pointer disabled:opacity-50"
            >
              Save Evaluation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={endConfirmOpen} onOpenChange={setEndConfirmOpen}>
        <AlertDialogContent className="w-[calc(100%-2rem)]! max-w-[520px]! rounded-2xl p-5">
          <div className="flex items-start gap-4">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400">
              <AlertTriangle className="size-5" />
            </div>
            <AlertDialogHeader className="text-left">
              <AlertDialogTitle className="text-base font-bold text-foreground">
                End {contest.title}?
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-1 text-sm leading-relaxed text-muted-foreground">
                This will immediately close submissions for{" "}
                <span className="font-semibold text-foreground">{contest.enrolledCount}</span>{" "}
                enrolled participants in{" "}
                <span className="font-mono font-semibold text-foreground">{contest.code}</span>{" "}
                and move the contest to Ended status. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
          </div>
          <AlertDialogFooter className="mt-2 gap-2 sm:justify-end">
            <AlertDialogCancel className="h-9 rounded-md! px-4 text-xs font-semibold cursor-pointer">
              Keep Running
            </AlertDialogCancel>
            <AlertDialogAction
              className="h-9 rounded-md! bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              onClick={() => {
                void updateStatusMutation
                  .mutateAsync({ slug: contest.slug, status: "ended", contestId: contest.id })
                  .then(() => {
                    setEndConfirmOpen(false);
                    toast.success(`${contest.code} ended.`);
                  })
                  .catch((err) => toast.error(getErrorMessage(err, "Failed to end contest.")));
              }}
            >
              End Contest Now
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function TrophyPlaceholder() {
  return (
    <div className="flex size-12 items-center justify-center rounded-full bg-brand/10 text-brand">
      <Award className="size-6" />
    </div>
  );
}
