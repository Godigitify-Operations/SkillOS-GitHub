"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpDown,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  History,
  Info,
  Loader2,
  Search,
  Sparkles,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/lib/auth/use-session";
import {
  ADMIN_SUBMISSIONS_PATH,
  INSTITUTE_SUBMISSIONS_PATH,
  MENTOR_SUBMISSIONS_PATH,
} from "@/lib/routes";
import { cn } from "@/lib/utils";
import { ApiError } from "@/services/errors";
import { MenuType, PermissionType } from "@/services/types/enums";
import type {
  InstituteSubmissionAttemptDto,
  InstituteSubmissionDetailDto,
  InstituteSubmissionRowDto,
  InstituteSubmissionStatus,
} from "@/services/types/institute-submissions";
import {
  useDownloadInstituteAttemptMutation,
  useDownloadInstituteBriefFileMutation,
  useGradeSubmissionMutation,
  useInstituteSubmissionDetailQuery,
  useInstituteSubmissionFiltersQuery,
  useInstituteSubmissionsListQuery,
  useInstituteSubmissionsSummaryQuery,
} from "../hooks/use-institute-submissions";
import {
  buildListQueryString,
  formatFileSize,
  formatUtcDateTime,
  getInitials,
  parseListSearchParams,
  toListApiParams,
  type ListUrlState,
} from "../utils/submission-format";
import { highlightCodeLine } from "../utils/code-highlight";
import { ReviewHistoryList } from "./review-history-list";

const AVATAR_COLORS = [
  "#1697A3",
  "#A38716",
  "#A31672",
  "#A31B16",
  "#A39016",
  "#1661A3",
  "#5A16A3",
];

function getAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function getSelectedAttempt(detail: InstituteSubmissionDetailDto | undefined): InstituteSubmissionAttemptDto | null {
  if (!detail || detail.attempts.length === 0) return null;
  const preferredId = detail.reviewedAttemptId ?? detail.countedAttemptId;
  return (
    detail.attempts.find((a) => a.attemptId === preferredId) ??
    detail.attempts.find((a) => a.isCountedForGrade) ??
    detail.attempts[0]
  );
}

type DetailTab = "submission" | "test-details" | "activity-log";

function submissionKey(row: InstituteSubmissionRowDto): string {
  return `${row.source}:${row.submissionId}`;
}

export function SubmissionsGradingWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { can, canSeeMenu } = useSession();

  const pathname = usePathname();
  const isSuperAdmin = canSeeMenu(MenuType.AdminDashboard);
  const canEdit = can(MenuType.InstituteSubmissions, PermissionType.Edit);
  const basePath = isSuperAdmin
    ? ADMIN_SUBMISSIONS_PATH
    : pathname.startsWith(MENTOR_SUBMISSIONS_PATH)
      ? MENTOR_SUBMISSIONS_PATH
      : INSTITUTE_SUBMISSIONS_PATH;

  const urlState = useMemo(() => parseListSearchParams(searchParams), [searchParams]);
  const [searchInput, setSearchInput] = useState(urlState.search);
  const [debouncedSearch, setDebouncedSearch] = useState(urlState.search);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlState.search);

  if (urlState.search !== prevUrlSearch) {
    setPrevUrlSearch(urlState.search);
    setSearchInput(urlState.search);
    setDebouncedSearch(urlState.search);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = searchInput.trim();
      setDebouncedSearch(trimmed);
      if (trimmed !== urlState.search) {
        updateUrl({ search: trimmed, page: 1 });
      }
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  function updateUrl(patch: Partial<ListUrlState>) {
    const next: ListUrlState = { ...urlState, ...patch, pageSize: 10 };
    const qs = buildListQueryString(next);
    router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
  }

  const effectiveUrlState = useMemo<ListUrlState>(
    () => ({ ...urlState, pageSize: 10 }),
    [urlState],
  );
  const listParams = useMemo(
    () => toListApiParams(effectiveUrlState, debouncedSearch),
    [effectiveUrlState, debouncedSearch],
  );
  const summaryParams = useMemo(
    () => ({
      cohortId: urlState.cohortId,
      programmeCourseId: urlState.programmeCourseId,
      contestId: urlState.contestId,
      workItemId: urlState.workItemId,
      workItemType: urlState.workItemType,
      search: debouncedSearch.trim() || undefined,
    }),
    [
      urlState.cohortId,
      urlState.programmeCourseId,
      urlState.contestId,
      urlState.workItemId,
      urlState.workItemType,
      debouncedSearch,
    ],
  );

  const listQuery = useInstituteSubmissionsListQuery(listParams);
  const summaryQuery = useInstituteSubmissionsSummaryQuery(summaryParams);
  const contestFiltersQuery = useInstituteSubmissionFiltersQuery({
    kind: "contest",
    page: 1,
    pageSize: 100,
  });
  const contestOptions = useMemo(
    () => contestFiltersQuery.data?.items ?? [],
    [contestFiltersQuery.data?.items],
  );
  const selectedContestLabel = useMemo(() => {
    if (!urlState.contestId) return null;
    return contestOptions.find((c) => c.id === urlState.contestId)?.label ?? null;
  }, [contestOptions, urlState.contestId]);

  const items = useMemo(() => listQuery.data?.items ?? [], [listQuery.data?.items]);
  const totalCount = listQuery.data?.totalCount ?? 0;
  const totalPages = Math.max(1, listQuery.data?.totalPages ?? 1);
  const summary = summaryQuery.data;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set());
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set());
  const [activeDetailTab, setActiveDetailTab] = useState<DetailTab>("submission");

  const groupedItems = useMemo(() => {
    const groups: {
      key: string;
      title: string;
      isContest: boolean;
      rows: InstituteSubmissionRowDto[];
    }[] = [];
    const indexByKey = new Map<string, number>();

    for (const row of items) {
      const key = row.programmeCourseId || row.courseTitle || "other";
      const existingIdx = indexByKey.get(key);
      if (existingIdx !== undefined) {
        groups[existingIdx].rows.push(row);
      } else {
        indexByKey.set(key, groups.length);
        groups.push({
          key,
          title: row.courseTitle || row.courseCode || "General Submissions",
          isContest: row.workItemType === "Contest",
          rows: [row],
        });
      }
    }
    return groups;
  }, [items]);

  function toggleGroupCollapsed(key: string) {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const activeSubmissionId = useMemo(() => {
    const selected = selectedId ? items.find((r) => submissionKey(r) === selectedId) : undefined;
    if (selected) {
      return selected.submissionId;
    }
    return items[0]?.submissionId ?? null;
  }, [items, selectedId]);
  const activeSubmissionKey = useMemo(() => {
    const selected = selectedId ? items.find((r) => submissionKey(r) === selectedId) : undefined;
    return selected ? submissionKey(selected) : items[0] ? submissionKey(items[0]) : null;
  }, [items, selectedId]);

  const activeRowIndex = useMemo(
    () => items.findIndex((r) => submissionKey(r) === activeSubmissionKey),
    [items, activeSubmissionKey],
  );
  const activeRow: InstituteSubmissionRowDto | null =
    activeRowIndex >= 0 ? items[activeRowIndex] : null;

  const activeSource = activeRow?.source ?? "LearnerWork";
  const detailQuery = useInstituteSubmissionDetailQuery(activeSubmissionId ?? "", activeSource);
  const detail = activeSubmissionId ? detailQuery.data : undefined;
  const attempt = useMemo(() => getSelectedAttempt(detail), [detail]);

  const maxPoints = detail?.summary.maxPoints ?? activeRow?.maxPoints ?? 100;
  const currentScore = detail?.summary.score ?? activeRow?.score ?? attempt?.autoScore ?? 0;
  const autoScore = attempt?.autoScore ?? null;
  const hasAutoScore = autoScore != null;

  const [gradingMode, setGradingMode] = useState<"auto" | "manual">(hasAutoScore ? "auto" : "manual");
  const [scoreInput, setScoreInput] = useState<string>(
    detail?.summary.score != null ? String(detail.summary.score) : hasAutoScore ? String(autoScore) : "",
  );
  const [feedbackInput, setFeedbackInput] = useState<string>(detail?.feedbackText ?? "");
  const [lastSyncedKey, setLastSyncedKey] = useState<string>("");

  const syncKey = `${activeSubmissionId ?? ""}:${detail?.version ?? ""}:${detail?.summary.score ?? ""}:${autoScore ?? ""}:${detail?.feedbackText ?? ""}`;
  if (syncKey !== lastSyncedKey) {
    setLastSyncedKey(syncKey);
    const isManual =
      !hasAutoScore ||
      Boolean(detail?.summary.isEdited) ||
      (detail?.summary.status === "Graded" &&
        detail.summary.score != null &&
        Number(detail.summary.score) !== Number(autoScore));
    setGradingMode(isManual ? "manual" : "auto");
    setScoreInput(
      detail?.summary.score != null
        ? String(detail.summary.score)
        : hasAutoScore
          ? String(autoScore)
          : "",
    );
    setFeedbackInput(detail?.feedbackText ?? "");
  }

  const gradeMutation = useGradeSubmissionMutation(activeSubmissionId ?? "", activeSource);
  const downloadAttemptMutation = useDownloadInstituteAttemptMutation(activeSubmissionId ?? "", activeSource);
  const downloadBriefFileMutation = useDownloadInstituteBriefFileMutation(activeSubmissionId ?? "", activeSource);

  async function handleSaveGrade() {
    if (!detail || !attempt || !canEdit || gradeMutation.isPending) return;

    if (gradingMode === "auto" && autoScore == null) {
      toast.error("Auto-graded score is not available for this submission.");
      return;
    }

    if (gradingMode === "manual" && scoreInput.trim() === "") {
      toast.error(`Score must be between 0 and ${maxPoints}.`);
      return;
    }

    const targetScore = gradingMode === "auto" ? autoScore! : Number(scoreInput);

    if (Number.isNaN(targetScore) || targetScore < 0 || targetScore > maxPoints) {
      toast.error(`Score must be between 0 and ${maxPoints}.`);
      return;
    }
    if (activeSource === "Contest" && !Number.isInteger(targetScore)) {
      toast.error("Contest scores must be whole points.");
      return;
    }

    try {
      await gradeMutation.mutateAsync({
        source: activeSource,
        attemptId: attempt.attemptId,
        expectedVersion: detail.version,
        score: targetScore,
        feedbackText:
          activeSource === "Contest"
            ? null
            : gradingMode === "manual" && feedbackInput.trim()
              ? feedbackInput.trim()
              : (detail.feedbackText ?? null),
      });
      toast.success("Score updated successfully.");
    } catch (err) {
      const message =
        err instanceof ApiError && err.message
          ? err.message
          : "Unable to save changes right now. Please try again.";
      toast.error(message);
    }
  }

  async function handleCopyCode() {
    if (!attempt?.sourceCode) return;
    try {
      await navigator.clipboard.writeText(attempt.sourceCode);
      toast.success("Code copied to clipboard.");
    } catch {
      toast.error("Unable to copy code.");
    }
  }

  async function handleDownloadAttemptFile() {
    if (!attempt) return;
    try {
      const res = await downloadAttemptMutation.mutateAsync(attempt.attemptId);
      window.open(res.url, "_blank", "noopener,noreferrer");
    } catch {
      toast.error("Unable to download file right now.");
    }
  }

  async function handleDownloadBriefFile(fileId: string) {
    try {
      const res = await downloadBriefFileMutation.mutateAsync(fileId);
      window.open(res.url, "_blank", "noopener,noreferrer");
    } catch {
      toast.error("Unable to download brief file.");
    }
  }

  const allVisibleChecked =
    items.length > 0 && items.every((row) => checkedIds.has(submissionKey(row)));

  function toggleAllVisible() {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleChecked) {
        for (const row of items) next.delete(submissionKey(row));
      } else {
        for (const row of items) next.add(submissionKey(row));
      }
      return next;
    });
  }

  function toggleRowChecked(id: string) {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleExportSelectedCsv() {
    const selectedRows = items.filter((r) => checkedIds.has(submissionKey(r)));
    if (selectedRows.length === 0) return;

    const escape = (val: string | number | null | undefined) => {
      let s = val == null ? "" : String(val);
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
      return `"${s.replace(/"/g, '""')}"`;
    };

    const header = ["Student", "Roll No", "Email", "Source", "Problem / Item", "Status", "Score", "Max Points", "Submitted At"];
    const lines = [
      header.join(","),
      ...selectedRows.map((r) =>
        [
          escape(r.learnerName),
          escape(r.rollNumber ?? ""),
          escape(r.learnerEmail),
          escape(r.courseTitle || r.courseCode),
          escape(r.workItemTitle || r.workItemCode),
          escape(r.status),
          escape(r.score ?? ""),
          escape(r.maxPoints),
          escape(r.lastSubmittedAt ?? ""),
        ].join(","),
      ),
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "submissions-export.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${selectedRows.length} submission(s) to CSV.`);
  }

  const contestCount = summary?.contests ?? 0;
  const autoGradedPercent =
    contestCount > 0
      ? Math.round(((summary?.autoGraded ?? 0) / contestCount) * 100)
      : summary && summary.total > 0
        ? Math.round((summary.graded / summary.total) * 100)
        : 0;

  const accuracyPercent =
    maxPoints > 0 ? Math.round((Number(currentScore) / maxPoints) * 100) : 0;

  const perCaseResultsUnavailable = attempt?.testResults?.some((t) => t.passed == null) ?? false;
  const passedTestsCount =
    attempt?.testsPassed ??
    (attempt?.testResults ? attempt.testResults.filter((t) => t.passed === true).length : 0);
  const totalTestsCount =
    attempt?.testsTotal ?? (attempt?.testResults ? attempt.testResults.length : 0);

  const manualAdjustment =
    autoScore != null && detail?.summary.score != null
      ? Number(detail.summary.score) - Number(autoScore)
      : null;

  const pageStart = totalCount === 0 ? 0 : (effectiveUrlState.page - 1) * 10 + 1;
  const pageEnd = Math.min(totalCount, effectiveUrlState.page * 10);

  const pageNumbers = useMemo(() => {
    const pages: (number | "ellipsis")[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i += 1) pages.push(i);
    } else {
      pages.push(1);
      if (effectiveUrlState.page > 3) pages.push("ellipsis");
      const start = Math.max(2, effectiveUrlState.page - 1);
      const end = Math.min(totalPages - 1, effectiveUrlState.page + 1);
      for (let i = start; i <= end; i += 1) pages.push(i);
      if (effectiveUrlState.page < totalPages - 2) pages.push("ellipsis");
      pages.push(totalPages);
    }
    return pages;
  }, [effectiveUrlState.page, totalPages]);

  const activeTabStatus: InstituteSubmissionStatus | undefined = urlState.status;

  return (
    <div className="flex flex-col gap-6">
      {/* Heading + Summary Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 xl:flex-nowrap">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-[28px] font-bold leading-[36px] tracking-[-0.0156em] text-foreground xl:text-[32px] xl:leading-[40px]">
            Submissions &amp; Grading
          </h1>
          <p className="text-sm leading-[22px] text-muted-foreground">
            Review student submissions, view auto-grading results, and update scores if needed.
          </p>
        </div>

        {/* Horizontal Assessment Summary Card */}
        <div className="flex shrink-0 flex-wrap items-center gap-4 rounded-2xl border border-border bg-white px-5 py-3 shadow-[0px_2px_12px_-2px_rgba(15,23,42,0.04)] xl:gap-6 xl:px-6">
          <div className="flex flex-col items-center justify-center gap-1 pr-1">
            <span className="max-w-[160px] truncate text-sm font-semibold leading-5 text-foreground">
              {selectedContestLabel ?? "All Submissions"}
            </span>
            <span className="inline-flex items-center rounded-full border border-emerald-600/20 bg-emerald-600 px-3 py-0.5 text-xs font-medium leading-4 text-white">
              {summary && summary.needsGrading === 0 && summary.total > 0
                ? "Completed"
                : "Active"}
            </span>
          </div>

          <div className="hidden h-10 w-px bg-border sm:block" />

          <div className="flex items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary">
              <Image
                src="/icons/submissions/total-students.svg"
                alt=""
                width={18}
                height={17}
                className="size-[18px]"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-semibold leading-5 text-foreground tabular-nums">
                {summary?.distinctLearners ?? summary?.total ?? 0}
              </span>
              <span className="text-xs font-medium leading-4 text-muted-foreground whitespace-nowrap">
                Total Students
              </span>
            </div>
          </div>

          <div className="hidden h-10 w-px bg-border sm:block" />

          <div className="flex items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary">
              <Image
                src="/icons/submissions/submissions-count.svg"
                alt=""
                width={19}
                height={19}
                className="size-[19px]"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-semibold leading-5 text-foreground tabular-nums">
                {summary?.total ?? 0}
              </span>
              <span className="text-xs font-medium leading-4 text-muted-foreground whitespace-nowrap">
                Submissions
              </span>
            </div>
          </div>

          <div className="hidden h-10 w-px bg-border sm:block" />

          <div className="flex items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary">
              <Image
                src="/icons/submissions/auto-graded.svg"
                alt=""
                width={19}
                height={19}
                className="size-[19px]"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-semibold leading-5 text-foreground tabular-nums">
                {autoGradedPercent}%
              </span>
              <span className="text-xs font-medium leading-4 text-muted-foreground whitespace-nowrap">
                {contestCount > 0 ? "Auto-graded" : "Graded"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Two-Panel Workspace */}
      <div className="grid flex-1 grid-cols-1 items-stretch gap-4 lg:grid-cols-[360px_minmax(0,1fr)] xl:grid-cols-[420px_minmax(0,1fr)]">
        {/* Left Panel: Student Submissions List */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]">
          {/* Submission status tabs */}
          <div className="grid grid-cols-3 border-b border-border">
            <button
              type="button"
              onClick={() => updateUrl({ status: undefined, page: 1 })}
              className={cn(
                "flex flex-col items-center justify-center px-2 py-3 text-center text-[13px] font-medium leading-[18px] transition-colors",
                activeTabStatus === undefined
                  ? "border-b-2 border-primary/40 bg-primary text-white"
                  : "bg-white text-muted-foreground hover:bg-muted",
              )}
            >
              <span>All Submissions</span>
              <span>({summary?.total ?? 0})</span>
            </button>

            <button
              type="button"
              onClick={() => updateUrl({ status: "Submitted", page: 1 })}
              className={cn(
                "flex flex-col items-center justify-center px-2 py-3 text-center text-[13px] font-medium leading-[18px] transition-colors",
                activeTabStatus === "Submitted"
                  ? "border-b-2 border-primary/40 bg-primary text-white"
                  : "bg-white text-muted-foreground hover:bg-muted",
              )}
            >
              <span>To Review</span>
              <span>({summary?.needsGrading ?? 0})</span>
            </button>

            <button
              type="button"
              onClick={() => updateUrl({ status: "Graded", page: 1 })}
              className={cn(
                "flex flex-col items-center justify-center px-2 py-3 text-center text-[13px] font-medium leading-[18px] transition-colors",
                activeTabStatus === "Graded"
                  ? "border-b-2 border-primary/40 bg-primary text-white"
                  : "bg-white text-muted-foreground hover:bg-muted",
              )}
            >
              <span>Graded</span>
              <span>({summary?.graded ?? 0})</span>
            </button>
          </div>

          {/* Search & Filter Row */}
          <div className="flex items-center gap-2 border-b border-border p-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label="Search submissions"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by student name, email or roll no."
                className="h-10 w-full rounded-lg border-border bg-background pl-9 pr-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:border-primary"
              />
            </div>

            {contestOptions.length > 0 && (
              <Select
                value={urlState.contestId ?? "all"}
                onValueChange={(value) =>
                  updateUrl({
                    contestId: !value || value === "all" ? undefined : value,
                    page: 1,
                  })
                }
              >
                <SelectTrigger
                  aria-label="Filter by contest"
                  className="h-[38px] max-w-[180px] shrink-0 gap-2 rounded-lg border-border bg-white px-3 text-xs font-medium text-foreground shadow-none hover:bg-muted focus-visible:border-primary focus-visible:ring-0"
                >
                  <SelectValue placeholder="All Sources">
                    {selectedContestLabel ?? "All Sources"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align="end" className="min-w-[180px] rounded-xl border-border bg-white p-1 shadow-md">
                  <SelectItem value="all" className="rounded-lg text-xs font-medium">
                    All Sources
                  </SelectItem>
                  {contestOptions.map((c) => (
                    <SelectItem key={c.id} value={c.id} className="rounded-lg text-xs font-medium">
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Bulk Selection Bar */}
          {checkedIds.size > 0 && (
            <div className="flex items-center justify-between gap-2 border-b border-primary/20 bg-primary/5 px-4 py-2">
              <span className="text-xs font-semibold text-primary tabular-nums">
                {checkedIds.size} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportSelectedCsv}
                  className="inline-flex items-center gap-1 rounded-md border border-primary/20 bg-white px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/10"
                >
                  <Download className="size-3" />
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => setCheckedIds(new Set())}
                  className="rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Table Header */}
          <div className="flex items-center gap-3 border-b border-border bg-muted/50 px-4 py-2">
            <Checkbox
              aria-label="Select all visible students"
              checked={allVisibleChecked}
              onCheckedChange={() => toggleAllVisible()}
            />
            <button
              type="button"
              onClick={() => updateUrl({
                sortBy: "learnerName",
                sortDirection: urlState.sortBy === "learnerName" && urlState.sortDirection === "asc" ? "desc" : "asc",
                page: 1,
              })}
              className="flex items-center gap-1 pl-2 text-xs font-medium text-foreground"
            >
              <span>Student</span>
              <ArrowUpDown className="size-3.5 text-muted-foreground" />
            </button>
            <button
              type="button"
              onClick={() => updateUrl({
                sortBy: "score",
                sortDirection: urlState.sortBy === "score" && urlState.sortDirection === "asc" ? "desc" : "asc",
                page: 1,
              })}
              className="ml-auto flex items-center gap-1 text-xs font-medium text-foreground"
            >
              <span>Score / Marks</span>
              <ArrowUpDown className="size-3.5 text-muted-foreground" />
            </button>
          </div>

          {/* Student Rows Container */}
          <div className="flex-1 divide-y divide-border overflow-y-auto">
            {listQuery.isLoading ? (
              <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
                <Loader2 className="mr-2 size-4 animate-spin" />
                Loading submissions...
              </div>
            ) : listQuery.isError ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <p className="text-sm font-semibold text-foreground">Unable to load submissions</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {listQuery.error instanceof ApiError && listQuery.error.message
                    ? listQuery.error.message
                    : "Unable to load submissions. Please try again."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => listQuery.refetch()}
                  className="mt-3"
                >
                  Retry
                </Button>
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <p className="text-sm font-semibold text-foreground">No submissions found</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Try adjusting your search or switching status tabs.
                </p>
              </div>
            ) : (
              groupedItems.map((group) => {
                const isCollapsed = collapsedGroups.has(group.key);
                return (
                  <div key={group.key} className="divide-y divide-border">
                    <button
                      type="button"
                      onClick={() => toggleGroupCollapsed(group.key)}
                      className="flex w-full items-center justify-between gap-2 bg-muted px-4 py-2 text-left transition-colors hover:bg-muted"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {group.isContest ? (
                          <Trophy className="size-3.5 shrink-0 text-primary" />
                        ) : (
                          <BookOpen className="size-3.5 shrink-0 text-primary" />
                        )}
                        <span className="truncate text-xs font-semibold text-foreground">
                          {group.title}
                        </span>
                        <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                          {group.isContest ? "Contest" : "Course"}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <span className="tabular-nums">{group.rows.length}</span>
                        <ChevronDown
                          className={cn(
                            "size-3.5 transition-transform",
                            isCollapsed && "-rotate-90",
                          )}
                        />
                      </div>
                    </button>

                    {!isCollapsed &&
                      group.rows.map((row) => {
                        const rowKey = submissionKey(row);
                        const isSelected = rowKey === activeSubmissionKey;
                        const isGraded = row.status === "Graded";
                        const isChecked = checkedIds.has(rowKey);

                        return (
                          <div
                            key={rowKey}
                            role="button"
                            tabIndex={0}
                            onClick={() => setSelectedId(rowKey)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                setSelectedId(rowKey);
                              }
                            }}
                            className={cn(
                              "flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors",
                              isSelected ? "bg-primary/10" : "bg-white hover:bg-muted",
                            )}
                          >
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="shrink-0"
                            >
                              <Checkbox
                                aria-label={`Select ${row.learnerName}`}
                                checked={isChecked}
                                onCheckedChange={() => toggleRowChecked(rowKey)}
                              />
                            </div>

                            <div className="flex min-w-0 flex-1 items-center gap-3 pl-2">
                              <div
                                className="flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-medium text-white"
                                style={{ backgroundColor: getAvatarColor(row.learnerId || row.learnerName) }}
                              >
                                {getInitials(row.learnerName)}
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[13px] font-semibold leading-[18px] text-foreground">
                                  {row.learnerName}
                                </p>
                                <p className="truncate font-mono text-xs font-medium leading-[18px] text-muted-foreground">
                                  {row.workItemCode && row.workItemTitle
                                    ? `${row.workItemCode} · ${row.workItemTitle}`
                                    : row.workItemCode || row.learnerEmail}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-3">
                              {isGraded ? (
                                <div className="flex size-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                                  <Check className="size-3 stroke-[3]" />
                                </div>
                              ) : (
                                <div className="flex size-5 items-center justify-center rounded-full border-2 border-border text-foreground">
                                  <Clock className="size-3" />
                                </div>
                              )}

                              <div className="flex flex-col items-end gap-1">
                                <span className="text-[13px] font-semibold leading-5 text-foreground tabular-nums">
                                  {row.score ?? "—"}{" "}
                                  <span className="font-normal text-muted-foreground">/ {row.maxPoints}</span>
                                </span>

                                {isGraded && row.source === "Contest" && row.isEdited ? (
                                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium leading-4 text-primary">
                                    Edited
                                  </span>
                                ) : isGraded && row.source === "Contest" ? (
                                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium leading-4 text-emerald-700 dark:text-emerald-300">
                                    Auto-graded
                                  </span>
                                ) : isGraded ? (
                                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium leading-4 text-emerald-700 dark:text-emerald-300">
                                    {row.gradedByName ? `Graded by ${row.gradedByName}` : "Graded"}
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium leading-4 text-amber-700 dark:text-amber-300">
                                    To Review
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination Footer */}
          <div className="flex items-center justify-between border-t border-border bg-white px-4 py-3">
            <span className="text-xs font-medium text-muted-foreground tabular-nums">
              Showing {pageStart}–{pageEnd} of {totalCount}
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous page"
                disabled={effectiveUrlState.page <= 1}
                onClick={() => updateUrl({ page: effectiveUrlState.page - 1 })}
                className="flex size-7 items-center justify-center rounded border border-border text-muted-foreground hover:bg-muted disabled:opacity-40"
              >
                <ChevronLeft className="size-4" />
              </button>

              {pageNumbers.map((pageItem, idx) =>
                pageItem === "ellipsis" ? (
                  <span key={`e-${idx}`} className="px-1 text-xs font-medium text-muted-foreground">
                    ...
                  </span>
                ) : (
                  <button
                    key={pageItem}
                    type="button"
                    onClick={() => updateUrl({ page: pageItem })}
                    className={cn(
                      "flex size-7 items-center justify-center rounded-[5px] text-xs font-medium tabular-nums",
                      pageItem === effectiveUrlState.page
                        ? "bg-primary text-white"
                        : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {pageItem}
                  </button>
                ),
              )}

              <button
                type="button"
                aria-label="Next page"
                disabled={effectiveUrlState.page >= totalPages}
                onClick={() => updateUrl({ page: effectiveUrlState.page + 1 })}
                className="flex size-7 items-center justify-center rounded border border-border text-muted-foreground hover:bg-muted disabled:opacity-40"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Right Panel: Selected Student Submission Details */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]">
          {!activeRow ? (
            <div className="flex flex-1 flex-col items-center justify-center p-12 text-center">
              <p className="text-base font-semibold text-foreground">No submission selected</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Select a student submission from the list to inspect their work and grade.
              </p>
            </div>
          ) : (
            <>
              {/* Student Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
                    {getInitials(activeRow.learnerName)}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-[18px] font-semibold leading-[22.5px] text-foreground">
                      {activeRow.learnerName}
                    </h2>
                    <p className="truncate text-[13px] leading-5 text-muted-foreground">
                      {activeRow.rollNumber
                        ? `Roll No: ${activeRow.rollNumber}`
                        : activeRow.workItemCode
                          ? `Code: ${activeRow.workItemCode}`
                          : ""}
                      {(activeRow.rollNumber || activeRow.workItemCode) && activeRow.learnerEmail
                        ? "  |  "
                        : ""}
                      {activeRow.learnerEmail ? `Email: ${activeRow.learnerEmail}` : ""}
                      {activeRow.lastSubmittedAt
                        ? `  ·  ${formatUtcDateTime(activeRow.lastSubmittedAt)}`
                        : ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Previous student"
                    disabled={activeRowIndex <= 0}
                    onClick={() => {
                      if (activeRowIndex > 0) {
                        setSelectedId(submissionKey(items[activeRowIndex - 1]));
                      }
                    }}
                    className="flex size-8 items-center justify-center rounded-lg border border-border bg-white text-muted-foreground hover:bg-muted disabled:opacity-40"
                  >
                    <ChevronLeft className="size-[18px]" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next student"
                    disabled={activeRowIndex < 0 || activeRowIndex >= items.length - 1}
                    onClick={() => {
                      if (activeRowIndex >= 0 && activeRowIndex < items.length - 1) {
                        setSelectedId(submissionKey(items[activeRowIndex + 1]));
                      }
                    }}
                    className="flex size-8 items-center justify-center rounded-lg border border-border bg-white text-muted-foreground hover:bg-muted disabled:opacity-40"
                  >
                    <ChevronRight className="size-[18px]" />
                  </button>
                </div>
              </div>

              {/* Detail Tabs */}
              <div className="flex items-center gap-6 border-b border-border px-6">
                <button
                  type="button"
                  onClick={() => setActiveDetailTab("submission")}
                  className={cn(
                    "flex items-center gap-1.5 py-3 text-[13px] font-medium leading-[18px] transition-colors",
                    activeDetailTab === "submission"
                      ? "border-b-2 border-primary text-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Code2 className="size-4" />
                  <span>Submission &amp; Grading</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDetailTab("test-details")}
                  className={cn(
                    "flex items-center gap-1.5 py-3 text-[13px] font-medium leading-[18px] transition-colors",
                    activeDetailTab === "test-details"
                      ? "border-b-2 border-primary text-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Info className="size-4" />
                  <span>Test Details</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDetailTab("activity-log")}
                  className={cn(
                    "flex items-center gap-1.5 py-3 text-[13px] font-medium leading-[18px] transition-colors",
                    activeDetailTab === "activity-log"
                      ? "border-b-2 border-primary text-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <History className="size-4" />
                  <span>Activity Log</span>
                </button>
              </div>

              {/* Tab Content */}
              {detailQuery.isLoading ? (
                <div className="flex flex-1 items-center justify-center bg-muted/40 p-12 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Loading submission details...
                </div>
              ) : detailQuery.isError ? (
                <div className="flex flex-1 flex-col items-center justify-center bg-muted/40 p-12 text-center">
                  <p className="text-sm font-semibold text-foreground">Unable to load submission details</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {detailQuery.error instanceof ApiError && detailQuery.error.message
                      ? detailQuery.error.message
                      : "Please try again."}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => detailQuery.refetch()}
                    className="mt-3"
                  >
                    Retry
                  </Button>
                </div>
              ) : activeDetailTab === "submission" ? (
                <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto bg-muted/40 p-6 xl:grid-cols-12">
                  {/* Left Column (~58% -> 7 cols) */}
                  <div className="flex flex-col gap-4 xl:col-span-7">
                    {/* Submitted Solution Card */}
                    <article className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="flex size-7 items-center justify-center rounded-[6px] bg-primary">
                            <Image
                              src="/icons/submissions/submitted-solution.svg"
                              alt=""
                              width={16}
                              height={16}
                              className="size-4"
                            />
                          </div>
                          <h3 className="text-base font-semibold leading-6 text-foreground">
                            Submitted Solution
                          </h3>
                        </div>
                        {(attempt?.executionTimeMs != null || activeRow.runtimeMs != null) && (
                          <span className="rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs font-medium text-muted-foreground tabular-nums">
                            {attempt?.executionTimeMs ?? activeRow.runtimeMs} ms
                          </span>
                        )}
                      </div>

                      {attempt?.sourceCode || attempt?.kind === "Code" ? (
                        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
                          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2">
                            <div className="flex items-center gap-2 rounded border border-slate-500/30 bg-slate-950 px-3 py-1">
                              <Code2 className="size-4 text-amber-400" />
                              <span className="text-xs font-medium text-white">
                                {attempt?.language || "Code"}
                              </span>
                              <ChevronDown className="size-3.5 text-white/70" />
                            </div>
                            <button
                              type="button"
                              aria-label="Copy submitted code"
                              onClick={handleCopyCode}
                              className="text-slate-300 transition-colors hover:text-white"
                            >
                              <Copy className="size-[18px]" />
                            </button>
                          </div>

                          <div className="h-[220px] overflow-auto p-3 font-mono text-xs leading-6 text-white">
                            {attempt?.sourceCode ? (
                              attempt.sourceCode.split("\n").map((line, i) => (
                                <div key={i} className="flex gap-3">
                                  <span className="w-6 shrink-0 select-none text-right text-slate-300">
                                    {i + 1}
                                  </span>
                                  <span className="whitespace-pre">{highlightCodeLine(line)}</span>
                                </div>
                              ))
                            ) : (
                              <p className="p-2 text-white/60">No source code submitted.</p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted p-4">
                          {attempt?.fileName && (
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5">
                                <FileText className="size-5 text-primary" />
                                <div>
                                  <p className="text-sm font-medium text-foreground">
                                    {attempt.fileName}
                                  </p>
                                  {formatFileSize(attempt.fileSizeBytes) && (
                                    <p className="text-xs text-muted-foreground">
                                      {formatFileSize(attempt.fileSizeBytes)}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={handleDownloadAttemptFile}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                              >
                                <Download className="size-3.5" />
                                Download
                              </button>
                            </div>
                          )}
                          {attempt?.externalUrl && (
                            <a
                              href={attempt.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                            >
                              <ExternalLink className="size-3.5" />
                              {attempt.externalUrl}
                            </a>
                          )}
                          {!attempt?.fileName && !attempt?.externalUrl && (
                            <p className="text-xs text-muted-foreground">
                              No file or link attached to this attempt.
                            </p>
                          )}
                        </div>
                      )}
                    </article>

                    {/* Test Case Results Card */}
                    <article className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="flex size-7 items-center justify-center rounded-[6px] bg-primary">
                            <Image
                              src="/icons/submissions/test-cases.svg"
                              alt=""
                              width={16}
                              height={16}
                              className="size-4"
                            />
                          </div>
                          <h3 className="text-base font-semibold leading-6 text-foreground">
                            Test Case Results
                          </h3>
                        </div>

                        {totalTestsCount > 0 && perCaseResultsUnavailable ? (
                          <span className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium leading-4 text-muted-foreground">
                            Per-case results unavailable
                          </span>
                        ) : totalTestsCount > 0 ? (
                          <span
                            className={cn(
                              "rounded-full border px-3 py-1 text-xs font-medium leading-4 tabular-nums",
                              passedTestsCount === totalTestsCount
                                ? "border-emerald-600/20 bg-emerald-600 text-white"
                                : passedTestsCount > 0
                                  ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                  : "border-red-200 bg-red-50 text-red-600",
                            )}
                          >
                            {passedTestsCount} / {totalTestsCount} Passed
                          </span>
                        ) : (
                          <span className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium leading-4 text-muted-foreground">
                            No test cases
                          </span>
                        )}
                      </div>

                      {attempt?.testResults && attempt.testResults.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left">
                            <thead>
                              <tr className="border-y border-border bg-muted text-xs font-medium text-muted-foreground">
                                <th className="px-2 py-2">#</th>
                                <th className="px-2 py-2">Input</th>
                                <th className="px-2 py-2">Expected Output</th>
                                <th className="px-2 py-2">Your Output</th>
                                <th className="px-2 py-2 text-right">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border text-[13px]">
                              {attempt.testResults.map((tc, idx) => (
                                <tr key={`${tc.name}-${idx}`}>
                                  <td className="px-2 py-2.5 text-muted-foreground">{idx + 1}</td>
                                  <td className="max-w-[120px] truncate px-2 py-2.5 font-mono text-xs text-foreground">
                                    {tc.input ?? tc.name}
                                  </td>
                                  <td className="max-w-[120px] truncate px-2 py-2.5 font-mono text-xs text-foreground">
                                    {tc.expectedOutput ?? "—"}
                                  </td>
                                  <td className="max-w-[120px] truncate px-2 py-2.5 font-mono text-xs text-foreground">
                                    {tc.actualOutput ?? tc.verdict ?? (tc.passed == null ? "Not recorded" : tc.passed ? "Accepted" : "Failed")}
                                  </td>
                                  <td className="px-2 py-2.5 text-right">
                                    {tc.passed === true ? (
                                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/16 bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                        <Check className="size-3" />
                                        Passed
                                      </span>
                                    ) : tc.passed == null ? (
                                      <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                                        Unavailable
                                      </span>
                                    ) : tc.verdict === "Partial" ? (
                                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                                        Partial
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600">
                                        {tc.verdict === "Pending" ? "Pending" : "Failed"}
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-border bg-muted p-6 text-center text-xs text-muted-foreground">
                          No automated test case results recorded for this submission.
                        </div>
                      )}
                    </article>
                  </div>

                  {/* Right Column (~42% -> 5 cols) */}
                  <div className="flex flex-col gap-4 xl:col-span-5">
                    {/* Grading Card */}
                    <article className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="flex size-7 items-center justify-center rounded-[6px] bg-primary">
                            <Image
                              src="/icons/submissions/grading.svg"
                              alt=""
                              width={16}
                              height={16}
                              className="size-4"
                            />
                          </div>
                          <h3 className="text-base font-semibold leading-6 text-foreground">
                            Grading
                          </h3>
                        </div>

                        {activeRow.status === "Graded" && activeRow.source === "Contest" && activeRow.isEdited ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium leading-4 text-primary">
                            Edited
                          </span>
                        ) : activeRow.status === "Graded" && activeRow.source === "Contest" ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium leading-4 text-emerald-700 dark:text-emerald-300">
                            <Sparkles className="size-3.5" />
                            Auto-graded
                          </span>
                        ) : activeRow.status === "Graded" ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium leading-4 text-emerald-700 dark:text-emerald-300">
                            <Check className="size-3.5" />
                            {activeRow.gradedByName ? `Graded by ${activeRow.gradedByName}` : "Graded"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs font-medium leading-4 text-amber-700 dark:text-amber-300">
                            <Clock className="size-3.5" />
                            To Review
                          </span>
                        )}
                      </div>

                      {/* Soft Lavender Score Box */}
                      <div className="flex items-center justify-between rounded-2xl border border-primary/33 bg-primary/5 p-4">
                        <div className="flex flex-col">
                          <span className="text-xs font-medium leading-4 text-muted-foreground">
                            Score
                          </span>
                          <div className="mt-1 flex items-baseline gap-1.5">
                            <span className="text-[36px] font-bold leading-9 tracking-[-0.0208em] text-primary tabular-nums">
                              {currentScore}
                            </span>
                            <span className="text-base font-semibold leading-6 text-muted-foreground tabular-nums">
                              / {maxPoints}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col items-center rounded-xl border border-border bg-white px-4 py-2 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]">
                          <span className="text-base font-semibold leading-5 text-foreground tabular-nums">
                            {accuracyPercent}%
                          </span>
                          <span className="text-xs font-medium leading-4 text-muted-foreground">
                            Accuracy
                          </span>
                        </div>
                      </div>

                      {/* Radio Options */}
                      <RadioGroup
                        value={gradingMode}
                        onValueChange={(value) => {
                          if (value === "auto" && !hasAutoScore) return;
                          const nextMode = value === "auto" ? "auto" : "manual";
                          setGradingMode(nextMode);
                          if (nextMode === "auto" && autoScore != null) {
                            setScoreInput(String(autoScore));
                          }
                        }}
                        className="flex flex-col gap-2"
                      >
                        {hasAutoScore && (
                          <label
                            className={cn(
                              "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                              gradingMode === "auto"
                                ? "border-primary/35 bg-primary/5"
                                : "border-border bg-card",
                            )}
                          >
                            <RadioGroupItem value="auto" className="mt-0.5" />
                            <div className="flex flex-col">
                              <span className="text-[13px] font-semibold leading-[18px] text-foreground">
                                Keep Auto-grading
                              </span>
                              <span className="text-xs leading-4 text-muted-foreground">
                                Use the system-evaluated score.
                              </span>
                            </div>
                          </label>
                        )}

                        <label
                          className={cn(
                            "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                            gradingMode === "manual"
                              ? "border-primary/35 bg-primary/5"
                              : "border-border bg-card",
                          )}
                        >
                          <RadioGroupItem value="manual" className="mt-0.5" />
                          <div className="flex flex-col">
                            <span className="text-[13px] font-semibold leading-[18px] text-foreground">
                              Edit Score Manually
                            </span>
                            <span className="text-xs leading-4 text-muted-foreground">
                              Override the score and provide a new grade.
                            </span>
                          </div>
                        </label>
                      </RadioGroup>

                      {/* Optional Feedback when editing manually (LearnerWork only) */}
                      {gradingMode === "manual" && activeSource !== "Contest" && (
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="manual-grade-feedback"
                            className="text-xs font-medium text-muted-foreground"
                          >
                            Feedback / Reason (optional)
                          </label>
                          <Textarea
                            id="manual-grade-feedback"
                            rows={2}
                            disabled={!canEdit}
                            value={feedbackInput}
                            onChange={(e) => setFeedbackInput(e.target.value)}
                            placeholder="Add a note for this manual score override..."
                            className="min-h-0 resize-none rounded-xl border-border bg-muted/50 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:bg-background"
                          />
                        </div>
                      )}

                      {/* Updated Score Footer */}
                      <div className="flex items-end justify-between gap-3 border-t border-border pt-3">
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="updated-score-input" className="text-sm font-medium leading-4 text-muted-foreground">
                            Updated Score
                          </label>
                          <div className="flex items-center gap-2">
                            <Input
                              id="updated-score-input"
                              aria-label="Updated score"
                              type="number"
                              min={0}
                              max={maxPoints}
                              step={activeSource === "Contest" ? 1 : 0.01}
                              disabled={!canEdit || gradingMode === "auto"}
                              value={scoreInput}
                              onChange={(e) => setScoreInput(e.target.value)}
                              className="h-[30px] w-16 rounded-[9px] border-border bg-muted px-2 text-center text-[13px] font-semibold text-foreground disabled:opacity-70"
                            />
                            <span className="text-xs font-medium text-muted-foreground tabular-nums">
                              / {maxPoints}
                            </span>
                          </div>
                        </div>

                        <Button
                          type="button"
                          disabled={!detail || !canEdit || gradeMutation.isPending || (gradingMode === "auto" && !hasAutoScore)}
                          onClick={handleSaveGrade}
                          className="h-10 rounded-[13px] border border-primary/15 bg-primary/10 px-6 text-[13px] font-semibold leading-[18px] text-primary shadow-none hover:bg-primary/15 disabled:opacity-50"
                        >
                          {gradeMutation.isPending ? "Saving..." : "Save Changes"}
                        </Button>
                      </div>
                    </article>

                    {/* Question Assessment Card */}
                    <article className="flex flex-col gap-2 rounded-2xl border border-border bg-white p-4 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]">
                      <div className="flex items-center gap-2 pb-1">
                        <div className="flex size-7 items-center justify-center rounded-[6px] bg-primary">
                          <Image
                            src="/icons/submissions/question-assessment.svg"
                            alt=""
                            width={16}
                            height={16}
                            className="size-4"
                          />
                        </div>
                        <h3 className="text-base font-semibold leading-6 text-foreground">
                          Question Assessment
                        </h3>
                      </div>

                      <div className="flex flex-col divide-y divide-border">
                        <div className="flex items-center justify-between py-2.5">
                          <span className="text-[13px] text-muted-foreground">Total Marks</span>
                          <span className="text-sm font-semibold text-foreground tabular-nums">
                            {maxPoints}
                          </span>
                        </div>
                        <div className="flex items-center justify-between py-2.5">
                          <span className="text-[13px] text-muted-foreground">Auto-graded Marks</span>
                          <span className="text-sm font-semibold text-foreground tabular-nums">
                            {autoScore ?? "—"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between py-2.5">
                          <span className="text-[13px] text-muted-foreground">Manual Adjustment</span>
                          <span className="text-sm font-semibold text-muted-foreground tabular-nums">
                            {manualAdjustment != null && manualAdjustment !== 0
                              ? `${manualAdjustment > 0 ? "+" : ""}${manualAdjustment}`
                              : "—"}
                          </span>
                        </div>
                      </div>

                      <div className="mt-1 flex items-center justify-between rounded-xl border border-primary/33 bg-primary/5 px-3 py-2">
                        <span className="text-sm font-semibold text-primary">Final Score</span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-[18px] font-semibold leading-[26px] text-primary tabular-nums">
                            {currentScore}
                          </span>
                          <span className="text-[13px] font-semibold text-muted-foreground tabular-nums">
                            / {maxPoints}
                          </span>
                        </div>
                      </div>
                    </article>
                  </div>
                </div>
              ) : activeDetailTab === "test-details" ? (
                <div className="flex-1 overflow-y-auto bg-muted/40 p-6">
                  <div className="rounded-2xl border border-border bg-white p-5 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                      <div>
                        <h3 className="text-base font-semibold text-foreground">
                          {detail?.brief.title || activeRow.workItemTitle}
                        </h3>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {activeRow.courseCode} · {activeRow.courseTitle} · {activeRow.batchName}
                        </p>
                      </div>
                      {detail?.brief.dueAt && (
                        <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                          Due: {formatUtcDateTime(detail.brief.dueAt)}
                        </span>
                      )}
                    </div>

                    {detail?.brief.content ? (
                      detail.brief.contentFormat === "html" ? (
                        <div
                          className="prose prose-sm dark:prose-invert mt-4 max-w-none text-sm leading-relaxed text-muted-foreground"
                          dangerouslySetInnerHTML={{ __html: detail.brief.content }}
                        />
                      ) : (
                        <div className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                          {detail.brief.content}
                        </div>
                      )
                    ) : (
                      <p className="mt-4 text-sm text-muted-foreground">
                        No description provided.
                      </p>
                    )}

                    {detail?.brief.files && detail.brief.files.length > 0 && (
                      <div className="mt-5 border-t border-border pt-4">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Attached Brief Files
                        </h4>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {detail.brief.files.map((file) => (
                            <button
                              key={file.id}
                              type="button"
                              onClick={() => handleDownloadBriefFile(file.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                            >
                              <Download className="size-3.5 text-primary" />
                              {file.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto bg-muted/40 p-6">
                  <ReviewHistoryList
                    history={detail?.reviewHistory ?? []}
                    attempts={detail?.attempts ?? []}
                  />
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
