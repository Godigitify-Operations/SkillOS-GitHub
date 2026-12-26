"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ColumnFiltersState } from "@tanstack/react-table";
import {
  AlertCircle,
  ArrowRight,
  CheckCheck,
  ClipboardCheck,
  Clock3,
  Code2,
  FileText,
  Inbox,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DataTable,
  DataTableColumnHeader,
  type ColumnDef,
  type ColumnFilterConfig,
} from "@/components/ui/data-table";
import { useSession } from "@/lib/auth/use-session";
import {
  INSTITUTE_SUBMISSIONS_PATH,
  MENTOR_PATH,
  MENTOR_SUBMISSIONS_PATH,
} from "@/lib/routes";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { cn } from "@/lib/utils";
import { ApiError } from "@/services/errors";
import { MenuType, PermissionType } from "@/services/types/enums";
import {
  formatSubmissionStatusLabel,
  type InstituteSubmissionRowDto,
  type InstituteSubmissionStatus,
  type InstituteSubmissionWorkItemType,
} from "@/services/types/institute-submissions";
import {
  fetchNextInstituteSubmission,
  useInstituteSubmissionFiltersQuery,
  useInstituteSubmissionsListQuery,
  useInstituteSubmissionsSummaryQuery,
} from "../hooks/use-institute-submissions";
import { InstituteSubmissionsSkeleton } from "./institute-submissions-skeletons";
import {
  buildListQueryString,
  formatUtcDateTime,
  getInitials,
  parseListSearchParams,
  STATUS_STYLES,
  toListApiParams,
  type ListUrlState,
} from "../utils/submission-format";

function toStartOfLocalDayIso(date: Date): string {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).toISOString();
}

function toEndOfLocalDayIso(date: Date): string {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999).toISOString();
}

export function InstituteSubmissionsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const submissionsBasePath = pathname.startsWith(MENTOR_PATH)
    ? MENTOR_SUBMISSIONS_PATH
    : INSTITUTE_SUBMISSIONS_PATH;
  const { can } = useSession();
  const canEdit = can(MenuType.InstituteSubmissions, PermissionType.Edit);

  const urlState = useMemo(() => parseListSearchParams(searchParams), [searchParams]);
  const [searchInput, setSearchInput] = useState(urlState.search);
  const [debouncedSearch, setDebouncedSearch] = useState(urlState.search);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlState.search);
  const [studentInput, setStudentInput] = useState(urlState.studentSearch);
  const [prevUrlStudent, setPrevUrlStudent] = useState(urlState.studentSearch);
  const debouncedStudent = useDebouncedValue(studentInput, 300);
  const [startingNext, setStartingNext] = useState(false);

  // Sync local search input when URL changes via browser Back/Forward or Reset
  if (urlState.search !== prevUrlSearch) {
    setPrevUrlSearch(urlState.search);
    setSearchInput(urlState.search);
    setDebouncedSearch(urlState.search);
  }

  // Sync local student filter input when URL changes via browser Back/Forward or Reset
  if (urlState.studentSearch !== prevUrlStudent) {
    setPrevUrlStudent(urlState.studentSearch);
    setStudentInput(urlState.studentSearch);
  }

  // Debounce global search (~300 ms) and push to URL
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

  // Debounce student column filter (~300 ms) and push to URL
  useEffect(() => {
    const trimmed = debouncedStudent.trim();
    if (trimmed !== urlState.studentSearch) {
      updateUrl({ studentSearch: trimmed, page: 1 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedStudent]);

  function updateUrl(patch: Partial<ListUrlState>) {
    const next: ListUrlState = { ...urlState, ...patch };
    const qs = buildListQueryString(next);
    router.replace(qs ? `${submissionsBasePath}?${qs}` : submissionsBasePath, {
      scroll: false,
    });
  }

  const listParams = useMemo(() => toListApiParams(urlState, debouncedSearch), [urlState, debouncedSearch]);
  const summaryParams = useMemo(
    () => ({
      cohortId: urlState.cohortId,
      programmeCourseId: urlState.programmeCourseId,
      search: debouncedSearch.trim() || undefined,
    }),
    [urlState.cohortId, urlState.programmeCourseId, debouncedSearch],
  );

  const listQuery = useInstituteSubmissionsListQuery(listParams);
  const summaryQuery = useInstituteSubmissionsSummaryQuery(summaryParams);
  const cohortFiltersQuery = useInstituteSubmissionFiltersQuery({ kind: "cohort", page: 1, pageSize: 100 });
  const courseFiltersQuery = useInstituteSubmissionFiltersQuery({
    kind: "programmeCourse",
    cohortId: urlState.cohortId,
    page: 1,
    pageSize: 100,
  });

  const listData = listQuery.data;
  const summary = summaryQuery.data;

  // If a mutation makes the current last page empty, move back to the final available page.
  useEffect(() => {
    if (listData && listData.totalPages >= 1 && urlState.page > listData.totalPages) {
      updateUrl({ page: listData.totalPages });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listData?.totalPages, urlState.page]);

  const currentListQueryString = buildListQueryString(urlState);
  const currentListHref = currentListQueryString
    ? `${submissionsBasePath}?${currentListQueryString}`
    : submissionsBasePath;

  function buildReviewHref(submissionId: string, source: "LearnerWork" | "Contest" = "LearnerWork") {
    const base = `${submissionsBasePath}/${encodeURIComponent(submissionId)}`;
    const params = new URLSearchParams({ source });
    if (currentListHref) params.set("from", currentListHref);
    return `${base}?${params.toString()}`;
  }

  const hasFilters = Boolean(
    urlState.workItemType ||
    urlState.status ||
    urlState.cohortId ||
    urlState.programmeCourseId ||
    debouncedSearch.trim() ||
    urlState.studentSearch.trim() ||
    urlState.workItemSearch.trim() ||
    urlState.submittedFrom ||
    urlState.submittedTo,
  );

  function resetFilters() {
    setSearchInput("");
    setDebouncedSearch("");
    updateUrl({
      cohortId: undefined,
      programmeCourseId: undefined,
      status: undefined,
      workItemType: undefined,
      search: "",
      studentSearch: "",
      workItemSearch: "",
      submittedFrom: undefined,
      submittedTo: undefined,
      page: 1,
    });
  }

  async function handleStartGrading() {
    if (!canEdit || startingNext) return;
    setStartingNext(true);
    try {
      const next = await fetchNextInstituteSubmission({
        cohortId: urlState.cohortId,
        programmeCourseId: urlState.programmeCourseId,
        workItemType: urlState.workItemType,
        search: debouncedSearch.trim() || undefined,
        studentSearch: urlState.studentSearch.trim() || undefined,
        workItemSearch: urlState.workItemSearch.trim() || undefined,
        submittedFrom: urlState.submittedFrom,
        submittedTo: urlState.submittedTo,
        sortBy: "lastSubmittedAt",
        sortDirection: urlState.sortDirection,
      });
      if (!next.submissionId) {
        toast.info("All submissions in this scope are already graded.");
        return;
      }
      router.push(buildReviewHref(next.submissionId, next.source ?? "LearnerWork"));
    } catch {
      toast.error("Unable to load the next submission right now. Please try again.");
    } finally {
      setStartingNext(false);
    }
  }

  const cohortOptions = useMemo(
    () => (cohortFiltersQuery.data?.items ?? []).map((o) => ({ label: o.label, value: o.id })),
    [cohortFiltersQuery.data?.items],
  );

  const courseOptions = useMemo(
    () => (courseFiltersQuery.data?.items ?? []).map((o) => ({ label: o.label, value: o.id })),
    [courseFiltersQuery.data?.items],
  );

  const columnFilterConfig = useMemo<Record<string, ColumnFilterConfig>>(
    () => ({
      student: { type: "text", placeholder: "Search student..." },
      batchName: { type: "select", placeholder: "All batches", options: cohortOptions },
      courseTitle: { type: "select", placeholder: "All courses", options: courseOptions },
      lastSubmittedAt: { type: "dateRange", placeholder: "Date range" },
      status: {
        type: "select",
        placeholder: "All statuses",
        options: [
          { label: "Needs grading", value: "Submitted" },
          { label: "Graded", value: "Graded" },
        ],
      },
    }),
    [cohortOptions, courseOptions],
  );

  const columnFilters = useMemo<ColumnFiltersState>(() => {
    const filters: ColumnFiltersState = [];
    if (studentInput) filters.push({ id: "student", value: studentInput });
    if (urlState.cohortId) filters.push({ id: "batchName", value: urlState.cohortId });
    if (urlState.programmeCourseId) filters.push({ id: "courseTitle", value: urlState.programmeCourseId });
    if (urlState.submittedFrom || urlState.submittedTo) {
      filters.push({
        id: "lastSubmittedAt",
        value: {
          from: urlState.submittedFrom ? new Date(urlState.submittedFrom) : undefined,
          to: urlState.submittedTo ? new Date(urlState.submittedTo) : undefined,
        },
      });
    }
    if (urlState.status) filters.push({ id: "status", value: urlState.status });
    return filters;
  }, [
    studentInput,
    urlState.cohortId,
    urlState.programmeCourseId,
    urlState.submittedFrom,
    urlState.submittedTo,
    urlState.status,
  ]);

  function handleColumnFiltersChange(
    updater: ColumnFiltersState | ((old: ColumnFiltersState) => ColumnFiltersState),
  ) {
    const next = typeof updater === "function" ? updater(columnFilters) : updater;
    const byId = new Map(next.map((f) => [f.id, f.value]));

    const nextStudent = typeof byId.get("student") === "string" ? (byId.get("student") as string) : "";
    if (nextStudent !== studentInput) {
      setStudentInput(nextStudent);
    }

    const nextCohort = typeof byId.get("batchName") === "string" ? (byId.get("batchName") as string) || undefined : undefined;
    const cohortChanged = nextCohort !== urlState.cohortId;
    const nextCourse = cohortChanged
      ? undefined
      : typeof byId.get("courseTitle") === "string"
        ? (byId.get("courseTitle") as string) || undefined
        : undefined;
    const nextStatus = typeof byId.get("status") === "string"
      ? ((byId.get("status") as InstituteSubmissionStatus) || undefined)
      : undefined;

    const dateRange = byId.get("lastSubmittedAt") as { from?: Date; to?: Date } | undefined;
    const nextFrom = dateRange?.from ? toStartOfLocalDayIso(dateRange.from) : undefined;
    const nextTo = dateRange?.to ? toEndOfLocalDayIso(dateRange.to) : undefined;

    if (
      cohortChanged ||
      nextCourse !== urlState.programmeCourseId ||
      nextFrom !== urlState.submittedFrom ||
      nextTo !== urlState.submittedTo ||
      nextStatus !== urlState.status
    ) {
      updateUrl({
        cohortId: nextCohort,
        programmeCourseId: nextCourse,
        submittedFrom: nextFrom,
        submittedTo: nextTo,
        status: nextStatus,
        page: 1,
      });
    }
  }

  const columns = useMemo<ColumnDef<InstituteSubmissionRowDto>[]>(
    () => [
      {
        id: "student",
        accessorKey: "learnerName",
        header: "Student",
        enableSorting: false,
        enableColumnFilter: true,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-bold text-brand">
                {getInitials(item.learnerName)}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">{item.learnerName}</p>
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{item.learnerEmail}</p>
              </div>
            </div>
          );
        },
      },
      {
        id: "batchName",
        accessorKey: "batchName",
        header: "Batch",
        enableSorting: false,
        enableColumnFilter: true,
        cell: ({ row }) => (
          <span className="text-xs font-medium text-muted-foreground">{row.original.batchName || "—"}</span>
        ),
      },
      {
        id: "courseTitle",
        accessorKey: "courseTitle",
        header: "Course",
        enableSorting: false,
        enableColumnFilter: true,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">{item.courseCode || "—"}</p>
              {item.courseTitle && (
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{item.courseTitle}</p>
              )}
            </div>
          );
        },
      },
      {
        id: "submission",
        accessorKey: "workItemTitle",
        header: "Submission",
        enableSorting: false,
        enableColumnFilter: false,
        cell: ({ row }) => {
          const item = row.original;
          const isLab = item.workItemType === "Lab";
          return (
            <div className="min-w-0">
              <div className="mb-1 flex items-center gap-1.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                    isLab
                      ? "bg-brand/10 text-brand"
                      : "bg-violet-500/10 text-violet-700 dark:text-violet-300",
                  )}
                >
                  {isLab ? <Code2 className="size-3" /> : <FileText className="size-3" />}
                  {item.workItemType}
                </span>
                {item.workItemCode && (
                  <span className="text-[10px] font-medium text-muted-foreground">{item.workItemCode}</span>
                )}
                <span className="text-[10px] text-muted-foreground">· Attempt {item.attemptCount}</span>
              </div>
              <p className="truncate font-medium text-foreground">{item.workItemTitle}</p>
            </div>
          );
        },
      },
      {
        id: "lastSubmittedAt",
        accessorKey: "lastSubmittedAt",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Submitted on" />,
        enableSorting: true,
        enableColumnFilter: true,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div>
              <p className="whitespace-nowrap text-xs font-medium">{formatUtcDateTime(item.lastSubmittedAt)}</p>
              {item.isLate && (
                <p className="mt-0.5 text-[11px] font-medium text-orange-700 dark:text-orange-300">
                  Submitted late
                </p>
              )}
            </div>
          );
        },
      },
      {
        id: "status",
        accessorKey: "status",
        header: "Status",
        enableSorting: false,
        enableColumnFilter: true,
        cell: ({ row }) => {
          const item = row.original;
          const label = formatSubmissionStatusLabel(item.status);
          return (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold",
                STATUS_STYLES[item.status] ?? STATUS_STYLES.Submitted,
              )}
            >
              <span className="size-1.5 rounded-full bg-current" />
              {label}
            </span>
          );
        },
      },
      {
        id: "marks",
        header: "Marks",
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="whitespace-nowrap">
              <span className="font-semibold tabular-nums">{item.score ?? "—"}</span>
              <span className="text-xs text-muted-foreground tabular-nums"> / {item.maxPoints}</span>
            </div>
          );
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Action</span>,
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          const needsGrading = item.status === "Submitted";
          return (
            <div onClick={(e) => e.stopPropagation()} className="flex justify-end">
              <Button
                variant={needsGrading && canEdit ? "outline" : "ghost"}
                size="sm"
                render={<Link href={buildReviewHref(item.submissionId, item.source)} />}
                aria-label={`${needsGrading && canEdit ? "Grade" : "Review"} ${item.learnerName}'s ${item.workItemType.toLowerCase()}`}
                className={cn(
                  "h-8 min-w-20 gap-1.5 rounded-lg text-xs font-semibold",
                  needsGrading && canEdit
                    ? "border-brand/30 text-brand hover:border-brand/50 hover:bg-brand/5"
                    : "text-muted-foreground hover:text-brand",
                )}
              >
                {needsGrading && canEdit ? "Grade" : "Review"}
                <ArrowRight className="size-3.5" />
              </Button>
            </div>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canEdit, currentListQueryString],
  );

  const totalCount = summary?.total ?? 0;
  const needsGradingCount = summary?.needsGrading ?? 0;
  const gradedCount = summary?.graded ?? 0;
  const labsCount = summary?.labs ?? 0;
  const assignmentsCount = summary?.assignments ?? 0;
  const gradedPercent = totalCount > 0 ? Math.round((gradedCount / totalCount) * 100) : 0;

  const listError = listQuery.error;
  const isForbidden = listError instanceof ApiError && listError.status === 403;

  const tableHeader = (
    <div className="-mx-4 -mt-4 -mb-3 flex flex-wrap items-center justify-between gap-4 border-b px-5 pt-4">
      <div className="flex gap-5" role="group" aria-label="Submission type">
        {[
          { value: undefined, label: "All submissions", count: totalCount, icon: Inbox },
          { value: "Lab" as InstituteSubmissionWorkItemType, label: "Labs", count: labsCount, icon: Code2 },
          {
            value: "Assignment" as InstituteSubmissionWorkItemType,
            label: "Assignments",
            count: assignmentsCount,
            icon: FileText,
          },
        ].map((tab) => {
          const active = urlState.workItemType === tab.value;
          return (
            <button
              key={tab.label}
              type="button"
              aria-pressed={active}
              onClick={() => updateUrl({ workItemType: tab.value, page: 1 })}
              className={cn(
                "flex cursor-pointer items-center gap-2 border-b-2 pb-4 text-sm font-semibold transition-colors",
                active
                  ? "border-brand text-brand"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <tab.icon className="hidden size-4 sm:block" />
              {tab.label}
              <span className={cn("rounded-md px-1.5 py-0.5 text-[10px] tabular-nums", active ? "bg-brand/10" : "bg-muted")}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {listQuery.isFetching && !listQuery.isLoading && (
        <span className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" />
          Updating…
        </span>
      )}
    </div>
  );

  if (summaryQuery.isLoading && listQuery.isLoading) {
    return <InstituteSubmissionsSkeleton />;
  }

  return (
    <div className="flex flex-col gap-5 pt-2">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold leading-none tracking-tight text-foreground sm:text-[28px]">
            Submissions
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Review student work, grade labs and assignments, and share actionable feedback.
          </p>
        </div>
        {canEdit && (
          <Button
            type="button"
            disabled={!needsGradingCount || startingNext}
            onClick={handleStartGrading}
            className="h-10 gap-2 self-start rounded-xl bg-brand px-4.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-brand-hover sm:self-auto"
          >
            {startingNext ? <Loader2 className="size-4 animate-spin" /> : <ClipboardCheck className="size-4" />}
            Start grading
            <ArrowRight className="size-4" />
          </Button>
        )}
      </header>

      <section aria-label="Submission overview" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            title: "Total Submissions",
            count: totalCount,
            caption: `${labsCount} labs · ${assignmentsCount} assignments`,
            icon: Inbox,
            cardClass:
              "border-brand/25 bg-gradient-to-br from-brand-tint via-muted/30 to-white shadow-[0px_4px_16px_0px_rgba(51,70,201,0.08)]",
            labelClass: "text-brand",
            iconClass: "bg-brand text-white",
            pillText: "All work",
            pillClass: "bg-white/90 text-brand ring-1 ring-brand/25",
            captionClass: "text-muted-foreground",
            filter: undefined,
          },
          {
            title: "Needs Grading",
            count: needsGradingCount,
            caption: "Ready for your review",
            icon: Clock3,
            cardClass:
              "border-amber-200 bg-gradient-to-br from-amber-50 via-amber-50/40 to-white shadow-[0px_4px_16px_0px_rgba(245,158,11,0.08)]",
            labelClass: "text-amber-700",
            iconClass: "bg-amber-500 text-white",
            pillText: needsGradingCount > 0 ? "Pending" : "Caught up",
            pillClass: "bg-white/90 text-amber-700 ring-1 ring-amber-200",
            captionClass: "text-amber-800/75",
            filter: "Submitted" as InstituteSubmissionStatus,
          },
          {
            title: "Graded",
            count: gradedCount,
            caption: "Reviewed with marks",
            icon: CheckCheck,
            cardClass:
              "border-emerald-200 bg-gradient-to-br from-emerald-50 via-emerald-50/40 to-white shadow-[0px_4px_16px_0px_rgba(16,185,129,0.08)]",
            labelClass: "text-emerald-700",
            iconClass: "bg-emerald-500 text-white",
            pillText: `${gradedPercent}% complete`,
            pillClass: "bg-white/90 text-emerald-700 ring-1 ring-emerald-200",
            captionClass: "text-emerald-700/80",
            filter: "Graded" as InstituteSubmissionStatus,
          },
        ].map((stat) => {
          const isSelected = urlState.status === stat.filter;
          return (
            <button
              key={stat.title}
              type="button"
              onClick={() => updateUrl({ status: stat.filter, page: 1 })}
              className={cn(
                "flex cursor-pointer flex-col justify-between rounded-[18px] border p-5 text-left transition-all hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-brand",
                stat.cardClass,
                isSelected && "ring-2 ring-brand/40",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={cn("text-xs font-semibold tracking-wider uppercase", stat.labelClass)}>
                  {stat.title}
                </span>
                <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-[10px] shadow-xs", stat.iconClass)}>
                  <stat.icon className="size-4" />
                </div>
              </div>
              <div className="mt-3 flex min-h-[38px] items-center gap-2.5">
                <span className="text-2xl font-bold tabular-nums text-foreground">
                  {stat.count.toLocaleString()}
                </span>
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", stat.pillClass)}>
                  {isSelected && stat.filter ? "Filtered" : stat.pillText}
                </span>
              </div>
              <p className={cn("mt-1.5 text-xs", stat.captionClass)}>{stat.caption}</p>
            </button>
          );
        })}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand/15 bg-brand/[0.03] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-card text-brand shadow-2xs">
            <ClipboardCheck className="size-4.5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold">
              {needsGradingCount
                ? `${needsGradingCount.toLocaleString()} submission${needsGradingCount === 1 ? " is" : "s are"} waiting for your feedback`
                : "You’re all caught up!"}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {needsGradingCount
                ? "Pick up your next review below or click Start grading."
                : totalCount > 0
                  ? "Every submission in this scope has been reviewed."
                  : "Submissions will appear here once learners submit labs or assignments."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex min-w-36 items-center gap-3">
            <div
              className="h-2 w-28 overflow-hidden rounded-full bg-brand/10"
              role="progressbar"
              aria-label="Graded submissions"
              aria-valuenow={gradedCount}
              aria-valuemin={0}
              aria-valuemax={Math.max(totalCount, 1)}
            >
              <div
                className="h-full rounded-full bg-brand transition-all duration-300"
                style={{ width: `${gradedPercent}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-brand tabular-nums">{gradedPercent}% graded</span>
          </div>
          {needsGradingCount > 0 && urlState.status !== "Submitted" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => updateUrl({ status: "Submitted", page: 1 })}
              className="h-8 rounded-lg border-brand/25 bg-card text-xs font-semibold text-brand hover:bg-brand/5"
            >
              Show ungraded
            </Button>
          )}
        </div>
      </div>

      {isForbidden ? (
        <section role="alert" className="rounded-2xl border bg-card p-10 text-center">
          <AlertCircle className="mx-auto size-8 text-destructive" />
          <h2 className="mt-3 text-lg font-semibold">Access denied</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            You do not have permission to view institute submissions.
          </p>
        </section>
      ) : listQuery.isError ? (
        <section role="alert" className="rounded-2xl border bg-card p-10 text-center">
          <AlertCircle className="mx-auto size-8 text-destructive" />
          <h2 className="mt-3 text-lg font-semibold">Failed to load submissions</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {listError instanceof Error ? listError.message : "Something went wrong while fetching submissions."}
          </p>
          <Button type="button" variant="outline" onClick={() => listQuery.refetch()} className="mt-4">
            Try again
          </Button>
        </section>
      ) : (
        <section aria-label="Submissions list">
          <DataTable
            columns={columns}
            data={listData?.items ?? []}
            header={tableHeader}
            showToolbar={true}
            showToolbarSearch={true}
            searchPlaceholder="Search student, email, course, work item, or ID…"
            enableColumnFilters={true}
            initialShowColumnFilters={true}
            columnFilterConfig={columnFilterConfig}
            showFilterIndicator={true}
            columnLabels={{
              student: "Student",
              batchName: "Batch",
              courseTitle: "Course",
              lastSubmittedAt: "Submitted on",
              status: "Status",
            }}
            showPagination={true}
            showPageSizeSelect={true}
            pageSizeOptions={[10, 20, 50]}
            manualPagination={true}
            manualSorting={true}
            manualFiltering={true}
            rowCount={listData?.totalCount ?? 0}
            pageCount={listData?.totalPages ?? 1}
            state={{
              pagination: {
                pageIndex: urlState.page - 1,
                pageSize: urlState.pageSize,
              },
              sorting: [
                {
                  id: "lastSubmittedAt",
                  desc: urlState.sortDirection !== "asc",
                },
              ],
              globalFilter: searchInput,
              columnFilters,
            }}
            onGlobalFilterChange={(updater) => {
              const next = typeof updater === "function" ? updater(searchInput) : updater;
              setSearchInput(next ?? "");
            }}
            onColumnFiltersChange={handleColumnFiltersChange}
            onSortingChange={(updater) => {
              const prev = [{ id: "lastSubmittedAt", desc: urlState.sortDirection !== "asc" }];
              const next = typeof updater === "function" ? updater(prev) : updater;
              const entry = next.find((s) => s.id === "lastSubmittedAt");
              updateUrl({
                sortDirection: entry && !entry.desc ? "asc" : "desc",
                page: 1,
              });
            }}
            onPaginationChange={(updater) => {
              const prev = { pageIndex: urlState.page - 1, pageSize: urlState.pageSize };
              const next = typeof updater === "function" ? updater(prev) : updater;
              const pageSizeChanged = next.pageSize !== prev.pageSize;
              updateUrl({
                page: pageSizeChanged ? 1 : next.pageIndex + 1,
                pageSize: next.pageSize,
              });
            }}
            onRowClick={(row) => router.push(buildReviewHref(row.submissionId, row.source))}
            getRowId={(row) => row.submissionId}
            itemLabel="submissions"
            isLoading={listQuery.isLoading}
            emptyStateHeading={hasFilters ? "No matching submissions" : "No submissions yet"}
            emptyStateDescription={
              hasFilters
                ? "Try adjusting your search or filter selections."
                : "Submissions will appear here as soon as learners submit labs or assignments."
            }
            emptyStateActionLabel={hasFilters ? "Clear filters" : undefined}
            onEmptyStateAction={hasFilters ? resetFilters : undefined}
            className="rounded-2xl shadow-xs"
          />
        </section>
      )}
    </div>
  );
}
