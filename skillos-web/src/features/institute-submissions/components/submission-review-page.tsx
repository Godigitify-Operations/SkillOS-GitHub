"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCheck,
  ClipboardCheck,
  Clock3,
  Download,
  ExternalLink,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/lib/auth/use-session";
import {
  ADMIN_SUBMISSIONS_PATH,
  INSTITUTE_SUBMISSIONS_PATH,
  MENTOR_PATH,
  MENTOR_SUBMISSIONS_PATH,
  adminSubmissionPath,
  instituteSubmissionPath,
  mentorSubmissionPath,
} from "@/lib/routes";
import { cn } from "@/lib/utils";
import { ApiError } from "@/services/errors";
import { MenuType, PermissionType } from "@/services/types/enums";
import {
  formatSubmissionStatusLabel,
  type InstituteSubmissionDetailDto,
  type InstituteSubmissionSource,
} from "@/services/types/institute-submissions";
import {
  fetchNextInstituteSubmission,
  useDownloadInstituteBriefFileMutation,
  useGradeSubmissionMutation,
  useInstituteSubmissionDetailQuery,
} from "../hooks/use-institute-submissions";
import {
  formatUtcDateTime,
  getInitials,
  parseListSearchParams,
  STATUS_STYLES,
  validateSafeReturnPath,
} from "../utils/submission-format";
import { AttemptViewer } from "./attempt-viewer";
import { SubmissionReviewSkeleton } from "./institute-submissions-skeletons";
import { ReviewHistoryList } from "./review-history-list";

export function SubmissionReviewPage({ submissionId }: { submissionId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith(ADMIN_SUBMISSIONS_PATH);
  const isMentorRoute = pathname.startsWith(MENTOR_PATH);
  const searchParams = useSearchParams();
  const requestedSource = searchParams.get("source");
  const source: InstituteSubmissionSource = requestedSource === "Contest" ? "Contest" : "LearnerWork";
  const backHref = validateSafeReturnPath(searchParams.get("from"));

  const detailQuery = useInstituteSubmissionDetailQuery(submissionId, source);
  const detail = detailQuery.data;

  if (detailQuery.isLoading) {
    return <SubmissionReviewSkeleton />;
  }

  if (detailQuery.isError) {
    const err = detailQuery.error;
    const status = err instanceof ApiError ? err.status : undefined;
    if (status === 404) {
      return (
        <div className="space-y-4 py-8 text-center">
          <AlertCircle className="mx-auto size-10 text-muted-foreground" />
          <h1 className="text-xl font-semibold">Submission not found</h1>
          <p className="text-sm text-muted-foreground">
            This submission does not exist or is outside your authorized scope.
          </p>
          <Button variant="outline" render={<Link href={backHref} />}>
            <ArrowLeft className="size-4" />
            Back to submissions
          </Button>
        </div>
      );
    }
    if (status === 403) {
      return (
        <div className="space-y-4 py-8 text-center">
          <AlertCircle className="mx-auto size-10 text-destructive" />
          <h1 className="text-xl font-semibold">Access denied</h1>
          <p className="text-sm text-muted-foreground">
            You do not have permission to view this submission.
          </p>
          <Button variant="outline" render={<Link href={backHref} />}>
            <ArrowLeft className="size-4" />
            Back to submissions
          </Button>
        </div>
      );
    }

    return (
      <div className="space-y-4 py-8 text-center">
        <AlertCircle className="mx-auto size-10 text-destructive" />
        <h1 className="text-xl font-semibold">Unable to load submission</h1>
        <p className="text-sm text-muted-foreground">
          {err instanceof Error ? err.message : "Something went wrong while loading the submission."}
        </p>
        <div className="flex justify-center gap-3">
          <Button variant="outline" render={<Link href={backHref} />}>
            Back to submissions
          </Button>
          <Button onClick={() => detailQuery.refetch()}>Try again</Button>
        </div>
      </div>
    );
  }

  if (!detail) return null;

  return (
    <ReviewWorkspace
      key={`${detail.summary.source}:${detail.summary.submissionId}`}
      detail={detail}
      backHref={backHref}
      onReloadLatest={async () => (await detailQuery.refetch()).data}
      isReloading={detailQuery.isFetching}
      onNavigateNext={(nextId, nextSource) => {
        const target = isAdminRoute
          ? adminSubmissionPath(nextId)
          : isMentorRoute
            ? mentorSubmissionPath(nextId)
            : instituteSubmissionPath(nextId);
        const defaultBackPath = isAdminRoute
          ? ADMIN_SUBMISSIONS_PATH
          : isMentorRoute
            ? MENTOR_SUBMISSIONS_PATH
            : INSTITUTE_SUBMISSIONS_PATH;
        const params = new URLSearchParams({ source: nextSource });
        if (backHref !== defaultBackPath) params.set("from", backHref);
        router.push(
          `${target}?${params.toString()}`,
        );
      }}
      onNavigateBack={() => router.push(backHref)}
    />
  );
}

function ReviewWorkspace({
  detail,
  backHref,
  onReloadLatest,
  isReloading,
  onNavigateNext,
  onNavigateBack,
}: {
  detail: InstituteSubmissionDetailDto;
  backHref: string;
  onReloadLatest: () => Promise<InstituteSubmissionDetailDto | undefined>;
  isReloading: boolean;
  onNavigateNext: (nextId: string, source: InstituteSubmissionSource) => void;
  onNavigateBack: () => void;
}) {
  const { can } = useSession();
  const gradeMutation = useGradeSubmissionMutation(detail.summary.submissionId, detail.summary.source);
  const briefDownloadMutation = useDownloadInstituteBriefFileMutation(detail.summary.submissionId, detail.summary.source);

  const scoreInputRef = useRef<HTMLInputElement>(null);
  const feedbackInputRef = useRef<HTMLTextAreaElement>(null);

  const initialScore = detail.summary.score != null ? String(detail.summary.score) : "";
  const initialFeedback = detail.feedbackText ?? "";

  const [loadedVersion, setLoadedVersion] = useState(detail.version);
  const [baselineScore, setBaselineScore] = useState(initialScore);
  const [baselineFeedback, setBaselineFeedback] = useState(initialFeedback);
  const [score, setScore] = useState(initialScore);
  const [feedback, setFeedback] = useState(initialFeedback);
  const [selectedAttemptId, setSelectedAttemptId] = useState(
    detail.countedAttemptId || detail.attempts[0]?.attemptId || "",
  );
  const [formError, setFormError] = useState<{ field: "score" | "feedback" | "general"; message: string } | null>(null);
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);
  const [nextLookupError, setNextLookupError] = useState<string | null>(null);
  const [isAdvancingNext, setIsAdvancingNext] = useState(false);

  const isDirty = score !== baselineScore || feedback !== baselineFeedback;

  // Keep form synced when server data changes AND the user has no unsaved draft
  if (!isDirty && detail.version !== loadedVersion) {
    setLoadedVersion(detail.version);
    setBaselineScore(initialScore);
    setBaselineFeedback(initialFeedback);
    setScore(initialScore);
    setFeedback(initialFeedback);
    setConflictMessage(null);
    if (detail.countedAttemptId) {
      setSelectedAttemptId(detail.countedAttemptId);
    }
  }

  const hasNewerVersion = detail.version !== loadedVersion;

  // Warn on tab close/reload when there are unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const selectedAttempt = useMemo(
    () => detail.attempts.find((a) => a.attemptId === selectedAttemptId) ?? detail.attempts[0] ?? null,
    [detail.attempts, selectedAttemptId],
  );
  const isViewingCountedAttempt =
    Boolean(selectedAttempt) && selectedAttempt?.attemptId === detail.countedAttemptId;

  const hasCountedAttempt = Boolean(
    detail.countedAttemptId && detail.countedAttemptId !== "00000000-0000-0000-0000-000000000000",
  );
  const canGrade = can(MenuType.InstituteSubmissions, PermissionType.Edit) && hasCountedAttempt;
  const isPending = gradeMutation.isPending || isAdvancingNext;
  const canEditGrade = canGrade && isViewingCountedAttempt;

  const scorePercentPreview = useMemo(() => {
    const trimmed = score.trim();
    if (!trimmed || detail.summary.maxPoints <= 0) return null;
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > detail.summary.maxPoints) return null;
    return Math.round((parsed / detail.summary.maxPoints) * 100);
  }, [score, detail.summary.maxPoints]);

  function confirmDiscardIfDirty(): boolean {
    if (!isDirty) return true;
    return window.confirm("You have unsaved grade or feedback changes. Discard them?");
  }

  async function handleReloadLatest() {
    const latest = await onReloadLatest();
    const target = latest ?? detail;
    const nextScore = target.summary.score != null ? String(target.summary.score) : "";
    const nextFeedback = target.feedbackText ?? "";
    setBaselineScore(nextScore);
    setBaselineFeedback(nextFeedback);
    setScore(nextScore);
    setFeedback(nextFeedback);
    setLoadedVersion(target.version);
    setSelectedAttemptId(target.countedAttemptId || target.attempts[0]?.attemptId || "");
    setConflictMessage(null);
    setFormError(null);
  }

  function validateScoreInput(): number | null {
    const trimmed = score.trim();
    if (!trimmed) {
      setFormError({ field: "score", message: `Enter marks between 0 and ${detail.summary.maxPoints}.` });
      scoreInputRef.current?.focus();
      return null;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > detail.summary.maxPoints) {
      setFormError({ field: "score", message: `Marks must be between 0 and ${detail.summary.maxPoints}.` });
      scoreInputRef.current?.focus();
      return null;
    }
    if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
      setFormError({ field: "score", message: "Marks can have at most two decimal places." });
      scoreInputRef.current?.focus();
      return null;
    }
    if (feedback.trim().length > 10000) {
      setFormError({ field: "feedback", message: "Feedback cannot exceed 10,000 characters." });
      feedbackInputRef.current?.focus();
      return null;
    }
    return parsed;
  }

  async function advanceToNextSubmission() {
    setNextLookupError(null);
    setIsAdvancingNext(true);
    try {
      const qs = backHref.includes("?") ? backHref.split("?")[1] : "";
      const listState = parseListSearchParams(new URLSearchParams(qs));
      const nextId = await fetchNextInstituteSubmission({
        cohortId: listState.cohortId,
        programmeCourseId: listState.programmeCourseId,
        contestId: listState.contestId,
        workItemType: listState.workItemType,
        search: listState.search.trim() || undefined,
        studentSearch: listState.studentSearch.trim() || undefined,
        workItemSearch: listState.workItemSearch.trim() || undefined,
        submittedFrom: listState.submittedFrom,
        submittedTo: listState.submittedTo,
        sortBy: "lastSubmittedAt",
        sortDirection: listState.sortDirection,
        excludeSubmissionId: detail.summary.submissionId,
      });
      if (nextId.submissionId) {
        onNavigateNext(nextId.submissionId, nextId.source ?? "LearnerWork");
      } else {
        toast.success("You’re all caught up! No more submissions need grading.");
        onNavigateBack();
      }
    } catch {
      setNextLookupError("Grade was saved, but loading the next submission failed. You can retry below.");
    } finally {
      setIsAdvancingNext(false);
    }
  }

  async function handleSaveGrade(moveNext: boolean) {
    if (!canEditGrade || isPending) return;
    setFormError(null);
    setConflictMessage(null);
    setNextLookupError(null);

    const parsedScore = validateScoreInput();
    if (parsedScore === null) return;

    try {
      const updated = await gradeMutation.mutateAsync({
        source: detail.summary.source,
        attemptId: detail.countedAttemptId,
        expectedVersion: loadedVersion,
        score: parsedScore,
        feedbackText: feedback.trim() || null,
      });
      const nextScore = updated.summary.score != null ? String(updated.summary.score) : "";
      const nextFeedback = updated.feedbackText ?? "";
      setLoadedVersion(updated.version);
      setBaselineScore(nextScore);
      setBaselineFeedback(nextFeedback);
      setScore(nextScore);
      setFeedback(nextFeedback);
      toast.success("Grade saved");

      if (moveNext) {
        await advanceToNextSubmission();
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setConflictMessage(
          err.message || "This submission changed since you opened it. Reload the latest state to continue.",
        );
        return;
      }
      const message = err instanceof Error ? err.message : "Failed to save grade. Please try again.";
      setFormError({ field: "general", message });
    }
  }

  async function handleDownloadBriefFile(fileId: string) {
    try {
      const res = await briefDownloadMutation.mutateAsync(fileId);
      window.open(res.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to open attachment.");
    }
  }

  const isLab = detail.summary.workItemType === "Lab";
  const statusLabel = formatSubmissionStatusLabel(detail.summary.status);
  const showSeparateEmail =
    Boolean(detail.summary.learnerEmail) &&
    detail.summary.learnerEmail.toLowerCase() !== detail.summary.learnerName.toLowerCase();
  const studentSubline = [showSeparateEmail ? detail.summary.learnerEmail : null, detail.summary.batchName]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex flex-col gap-5 pt-2 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (confirmDiscardIfDirty()) onNavigateBack();
          }}
          className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-brand"
        >
          <ArrowLeft className="size-4" />
          Back to submissions
        </button>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-md bg-brand/10 px-2.5 py-1 font-semibold text-brand">
            {detail.summary.workItemType}
          </span>
          {detail.summary.workItemCode && (
            <span className="rounded-md bg-muted px-2.5 py-1 font-medium text-muted-foreground">
              {detail.summary.workItemCode}
            </span>
          )}
        </div>
      </div>

      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold leading-none tracking-tight text-foreground sm:text-[28px]">
            {detail.brief.title || detail.summary.workItemTitle || "Grade & review"}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {[detail.summary.courseCode, detail.summary.courseTitle].filter(Boolean).join(" · ") ||
              "Inspect submitted evidence and provide clear marks and actionable feedback."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <span className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold tabular-nums text-foreground shadow-2xs">
            {detail.summary.score != null
              ? `${detail.summary.score} / ${detail.summary.maxPoints} marks`
              : `${detail.summary.maxPoints} marks max`}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-2xs",
              STATUS_STYLES[detail.summary.status] ?? STATUS_STYLES.Submitted,
            )}
          >
            <span className="size-1.5 rounded-full bg-current" />
            {statusLabel}
          </span>
        </div>
      </header>

      {(hasNewerVersion || conflictMessage) && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-5 py-3.5 text-sm"
        >
          <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200">
            <AlertTriangle className="size-4 shrink-0" />
            <span>
              {conflictMessage ??
                "A newer version of this submission is available. Reload latest before saving to avoid overwriting changes."}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isReloading}
            onClick={handleReloadLatest}
            className="gap-1.5 rounded-xl"
          >
            <RefreshCw className={cn("size-3.5", isReloading && "animate-spin")} />
            Reload latest
          </Button>
        </div>
      )}

      <section
        aria-label="Student details"
        className="rounded-[18px] border border-brand/20 bg-gradient-to-br from-brand-tint/45 via-card to-white p-5 shadow-[0px_4px_16px_0px_rgba(51,70,201,0.06)]"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand text-sm font-bold text-white shadow-xs">
              {getInitials(detail.summary.learnerName)}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-foreground">{detail.summary.learnerName}</h2>
              {studentSubline && (
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{studentSubline}</p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 border-t border-border/70 pt-4 text-sm sm:grid-cols-4">
          <div>
            <p className="mb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Submitted on
            </p>
            <p className="font-medium text-foreground">{formatUtcDateTime(detail.summary.lastSubmittedAt)}</p>
          </div>
          <div>
            <p className="mb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Timing
            </p>
            <p
              className={cn(
                "flex items-center gap-1.5 font-medium",
                detail.summary.isLate
                  ? "text-orange-700 dark:text-orange-300"
                  : "text-emerald-700 dark:text-emerald-300",
              )}
            >
              <Clock3 className="size-3.5" />
              {detail.summary.isLate ? "Submitted late" : "On time"}
            </p>
          </div>
          <div>
            <p className="mb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Attempts
            </p>
            <p className="font-medium tabular-nums text-foreground">{detail.attempts.length}</p>
          </div>
          <div>
            <p className="mb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Last reviewed by
            </p>
            {detail.reviewer ? (
              <p className="truncate font-medium text-foreground" title={`${detail.reviewer.name} · ${formatUtcDateTime(detail.reviewer.reviewedAt)}`}>
                {detail.reviewer.name} · {formatUtcDateTime(detail.reviewer.reviewedAt)}
              </p>
            ) : (
              <p className="text-xs font-medium text-muted-foreground">Awaiting review</p>
            )}
          </div>
        </div>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-5">
          <section className="overflow-hidden rounded-[18px] border bg-card shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/20 px-5 py-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-brand uppercase">
                <BookOpen className="size-4" />
                {isLab ? "Lab brief" : "Assignment brief"}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md bg-card px-2.5 py-1 font-semibold tabular-nums ring-1 ring-border">
                  {detail.summary.maxPoints} marks
                </span>
                {detail.brief.dueAt && (
                  <span className="rounded-md bg-card px-2.5 py-1 text-muted-foreground ring-1 ring-border">
                    Due {formatUtcDateTime(detail.brief.dueAt)}
                  </span>
                )}
              </div>
            </div>

            <div className="p-5 sm:p-6">
              {detail.brief.content ? (
                <div
                  className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground"
                  dangerouslySetInnerHTML={{ __html: detail.brief.content }}
                />
              ) : (
                <p className="text-sm italic text-muted-foreground">
                  No written brief was provided for this {detail.summary.workItemType.toLowerCase()}.
                </p>
              )}

              {detail.brief.files.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-2 border-t pt-4">
                  {detail.brief.files.map((file) => (
                    <Button
                      key={file.id}
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={briefDownloadMutation.isPending}
                      onClick={() => handleDownloadBriefFile(file.id)}
                      className="h-8 gap-1.5 rounded-lg text-xs"
                    >
                      {file.isExternal ? <ExternalLink className="size-3.5" /> : <Download className="size-3.5" />}
                      {file.name}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {detail.attempts.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border bg-card px-5 py-3.5 shadow-xs">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-semibold text-muted-foreground">Viewing attempt</span>
                <Select
                  value={selectedAttempt?.attemptId ?? ""}
                  onValueChange={(nextId) => {
                    if (!nextId || nextId === selectedAttemptId) return;
                    setSelectedAttemptId(nextId);
                  }}
                >
                  <SelectTrigger aria-label="Select attempt" className="h-9 min-w-56 rounded-xl bg-background">
                    <SelectValue>
                      {selectedAttempt
                        ? `Attempt ${selectedAttempt.attemptNumber} · ${formatUtcDateTime(selectedAttempt.submittedAt)}`
                        : "Select attempt"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {detail.attempts.map((attempt) => (
                      <SelectItem key={attempt.attemptId} value={attempt.attemptId}>
                        Attempt {attempt.attemptNumber} · {formatUtcDateTime(attempt.submittedAt)}
                        {attempt.isCountedForGrade ? " (Counted)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {selectedAttempt?.isCountedForGrade ? (
                <span className="rounded-full bg-brand/10 px-3 py-1 text-[11px] font-semibold text-brand">
                  Counted for grade
                </span>
              ) : (
                <span className="rounded-full bg-muted px-3 py-1 text-[11px] font-medium text-muted-foreground">
                  Historical attempt (read-only)
                </span>
              )}
            </div>
          )}

          {!isViewingCountedAttempt && selectedAttempt && (
            <div className="rounded-[18px] border border-amber-500/30 bg-amber-500/10 px-5 py-3 text-xs text-amber-900 dark:text-amber-200">
              You are inspecting a historical attempt. Only the counted attempt can receive the current grade.
            </div>
          )}

          <AttemptViewer submissionId={detail.summary.submissionId} attempt={selectedAttempt} />
        </div>

        <aside className="space-y-4 xl:sticky xl:top-6">
          <section className="overflow-hidden rounded-[18px] border border-brand/20 bg-card shadow-[0px_4px_16px_0px_rgba(51,70,201,0.06)]">
            <div className="border-b bg-gradient-to-r from-brand-tint/60 to-card px-5 py-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2.5 font-semibold">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-white shadow-xs">
                    <ClipboardCheck className="size-4" />
                  </span>
                  Grade &amp; feedback
                </h2>
                {isDirty && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    <span className="size-1.5 rounded-full bg-current" />
                    Unsaved
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {canGrade
                  ? "Assess the counted attempt and share your review."
                  : "View-only access: you can inspect evidence and history but cannot grade."}
              </p>
            </div>

            <div className="space-y-5 p-5">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label htmlFor="submission-score" className="text-sm font-semibold">
                    Marks awarded
                  </label>
                  {scorePercentPreview !== null ? (
                    <span className="rounded-md bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand tabular-nums">
                      {scorePercentPreview}%
                    </span>
                  ) : (
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      0 – {detail.summary.maxPoints}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Input
                    ref={scoreInputRef}
                    id="submission-score"
                    type="number"
                    min={0}
                    max={detail.summary.maxPoints}
                    step="0.01"
                    disabled={!canEditGrade || isPending}
                    value={score}
                    onChange={(event) => {
                      setScore(event.target.value);
                      setFormError(null);
                    }}
                    placeholder="0"
                    aria-invalid={formError?.field === "score"}
                    aria-describedby={formError ? "grading-error" : undefined}
                    className="h-11 rounded-xl pr-24 text-lg font-bold tabular-nums"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-xs font-medium text-muted-foreground tabular-nums">
                    / {detail.summary.maxPoints} marks
                  </span>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="submission-feedback" className="text-sm font-semibold">
                    Feedback
                  </label>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {feedback.length.toLocaleString()} / 10,000
                  </span>
                </div>
                <Textarea
                  ref={feedbackInputRef}
                  id="submission-feedback"
                  rows={6}
                  disabled={!canEditGrade || isPending}
                  value={feedback}
                  onChange={(event) => {
                    setFeedback(event.target.value);
                    setFormError(null);
                  }}
                  placeholder="Share clear, actionable feedback for the student..."
                  aria-invalid={formError?.field === "feedback"}
                  aria-describedby={formError ? "grading-error" : undefined}
                  className="min-h-[140px] rounded-xl text-sm leading-relaxed"
                />
              </div>

              {formError && (
                <p id="grading-error" role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                  {formError.message}
                </p>
              )}

              {nextLookupError && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
                  <p>{nextLookupError}</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isAdvancingNext}
                    onClick={advanceToNextSubmission}
                    className="mt-2 h-8 rounded-lg text-xs"
                  >
                    Retry next submission
                  </Button>
                </div>
              )}

              {canGrade && (
                <div className="space-y-2.5 border-t pt-4">
                  <Button
                    type="button"
                    disabled={!canEditGrade || isPending}
                    onClick={() => handleSaveGrade(false)}
                    className="h-10 w-full rounded-xl bg-brand text-white shadow-xs hover:bg-brand-hover"
                  >
                    {gradeMutation.isPending && !isAdvancingNext ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <CheckCheck />
                    )}
                    Save grade
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    disabled={!canEditGrade || isPending}
                    onClick={() => handleSaveGrade(true)}
                    className="h-10 w-full rounded-xl"
                  >
                    {isAdvancingNext ? <Loader2 className="animate-spin" /> : <ArrowRight />}
                    Save &amp; grade next
                  </Button>
                </div>
              )}
            </div>
          </section>

          <ReviewHistoryList history={detail.reviewHistory} attempts={detail.attempts} />
        </aside>
      </div>
    </div>
  );
}
