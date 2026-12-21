"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatLocalScheduleSummary } from "@/lib/date-format";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable, type ColumnDef } from "@/components/ui/data-table";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { DotPill } from "@/components/shared/status-pill";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ADMIN_CONTESTS_PATH, contestEditPath, contestMonitorPath } from "@/lib/routes";
import { useContestsBasePath } from "../hooks/use-contests-base-path";
import { cn } from "@/lib/utils";
import { CONTEST_STATUS_META } from "../data/queries";
import { getErrorMessage } from "@/services/errors";
import { useSession } from "@/lib/auth/use-session";
import { MenuType, PermissionType } from "@/services/types/enums";
import {
  useDeleteInstituteContestMutation,
  useInstituteContests,
  useUpdateContestStatusMutation,
} from "../hooks/use-institute-contests";
import type { ContestStatus, InstituteContest } from "../types/contest";
import { ProgressRing } from "@/components/shared/progress-ring";

type StatusFilter = "all" | ContestStatus;

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
const DEFAULT_PAGE_SIZE = 10;

const CATEGORY_BADGE_STYLE: Record<InstituteContest["category"], string> = {
  sprint: "bg-brand-tint text-brand",
  exam: "bg-purple-100 text-purple-700",
  hackathon: "bg-amber-100 text-amber-700",
  lab: "bg-cyan-50 text-cyan-700",
  sql: "bg-teal-100 text-teal-700",
  placement: "bg-rose-100 text-rose-700",
};

export function InstituteContestsCatalogPage() {
  const router = useRouter();
  const contestsBasePath = useContestsBasePath();
  const isAdminConsole = contestsBasePath === ADMIN_CONTESTS_PATH;
  const searchParams = useSearchParams();
  const { can } = useSession();
  const canAddContest = can(MenuType.InstituteContests, PermissionType.Add);
  const canEditContest = can(MenuType.InstituteContests, PermissionType.Edit);
  const canDeleteContest = can(MenuType.InstituteContests, PermissionType.Delete);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [cohortFilter, setCohortFilter] = useState<string>("all");
  const parsedPage = Number(searchParams.get("page"));
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1;

  const parsedPageSize = Number(searchParams.get("pageSize"));
  const pageSize = PAGE_SIZE_OPTIONS.includes(parsedPageSize as (typeof PAGE_SIZE_OPTIONS)[number])
    ? parsedPageSize
    : DEFAULT_PAGE_SIZE;

  const {
    contests,
    totalCount,
    summary,
    isLoading,
    isError,
    error,
    refetch,
  } = useInstituteContests({
    page,
    pageSize,
    status: statusFilter === "all" ? undefined : statusFilter,
    cohort: cohortFilter === "all" ? undefined : cohortFilter,
    search: search.trim() || undefined,
  });
  const updateStatusMutation = useUpdateContestStatusMutation();
  const deleteContestMutation = useDeleteInstituteContestMutation();
  const [deleteTarget, setDeleteTarget] = useState<InstituteContest | null>(null);

  const updateUrlParams = (updates: { page?: number; pageSize?: number }) => {
    const next = new URLSearchParams(searchParams.toString());
    if (updates.page !== undefined) {
      if (updates.page <= 1) next.delete("page");
      else next.set("page", String(updates.page));
    }
    if (updates.pageSize !== undefined) {
      if (updates.pageSize === DEFAULT_PAGE_SIZE) next.delete("pageSize");
      else next.set("pageSize", String(updates.pageSize));
    }
    const qs = next.toString();
    router.replace(qs ? `${contestsBasePath}?${qs}` : contestsBasePath, { scroll: false });
  };

  const setPage = (nextPage: number) => updateUrlParams({ page: nextPage });
  const setPageSize = (nextSize: number) => updateUrlParams({ pageSize: nextSize, page: 1 });

  const hrefForPage = (targetPage: number): string => {
    const next = new URLSearchParams(searchParams.toString());
    if (targetPage <= 1) next.delete("page");
    else next.set("page", String(targetPage));
    const qs = next.toString();
    return qs ? `${contestsBasePath}?${qs}` : contestsBasePath;
  };

  const cohortOptions = summary.cohortOptions;

  const statusCounts: Record<StatusFilter, number> = {
    all: summary.totalAll,
    live: summary.liveCount,
    upcoming: summary.upcomingCount,
    draft: summary.draftCount,
    ended: summary.endedCount,
  };

  const metrics = useMemo(
    () => ({
      liveCount: summary.liveCount,
      liveParticipants: summary.liveParticipants,
      upcomingCount: summary.upcomingCount,
      nextUpcomingTitle: summary.nextUpcomingTitle ?? "None queued",
      totalEnrolled: summary.totalEnrolled,
      cohortCount: cohortOptions.length,
      avgIntegrity: summary.avgIntegrity.toFixed(1),
    }),
    [cohortOptions.length, summary],
  );

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedContests = contests;

  const hasActiveFilters =
    Boolean(search) || statusFilter !== "all" || cohortFilter !== "all";

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setCohortFilter("all");
    setPage(1);
  };

  const columns: ColumnDef<InstituteContest>[] = useMemo(
    () => [
      {
        accessorKey: "title",
        header: "Contest & Code",
        meta: { label: "Contest & Code" },
        cell: ({ row }) => {
          const contest = row.original;
          return (
            <div className="flex min-w-[195px] max-w-[235px] flex-col gap-1">
              <div className="flex items-center gap-1.5">
                <span className="rounded-md bg-brand-soft px-2 py-0.5 font-mono text-xs font-semibold text-brand">
                  {contest.code}
                </span>
                <span
                  className={cn(
                    "rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                    CATEGORY_BADGE_STYLE[contest.category] ?? "bg-brand-tint text-brand",
                  )}
                >
                  {contest.categoryLabel}
                </span>
              </div>
              <Link
                href={contestMonitorPath(contestsBasePath, contest.slug, contest.id)}
                onClick={(e) => e.stopPropagation()}
                className="truncate text-[13.5px] font-semibold text-foreground transition-colors hover:text-brand"
                title={contest.title}
              >
                {contest.title}
              </Link>
              <span className="inline-flex items-center gap-1 truncate text-xs text-muted-foreground">
                <Clock className="size-3 shrink-0" />
                <span className="truncate">
                  {formatLocalScheduleSummary(contest.startIso, contest.endIso, contest.scheduleSummary)}
                </span>
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "cohortName",
        header: "Target Cohort",
        meta: { label: "Target Cohort" },
        cell: ({ row }) => {
          const contest = row.original;
          return (
            <div className="flex min-w-[140px] max-w-[175px] flex-col gap-1">
              <span className="truncate text-xs font-medium text-foreground" title={contest.cohortName}>
                {contest.cohortName}
              </span>
              <span className="inline-flex w-fit items-center gap-1 rounded-full bg-muted/40 px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                <Users className="size-3" />
                {contest.enrolledCount} {contest.status === "draft" ? "registered" : "enrolled"}
              </span>
            </div>
          );
        },
      },
      {
        id: "structure",
        accessorFn: (row) => `${row.problemsCount} problems, ${row.totalPoints} pts, ${row.durationMinutes}m`,
        header: "Structure & Duration",
        meta: { label: "Structure & Duration" },
        cell: ({ row }) => {
          const contest = row.original;
          return (
            <div className="flex min-w-[130px] flex-col gap-1 whitespace-nowrap text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-foreground">
                <Layers className="size-3.5 text-brand" />
                {contest.problemsCount} {contest.problemsCount === 1 ? "Problem" : "Problems"} • {contest.totalPoints} pts
              </span>
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {contest.durationMinutes} mins • {contest.scoringModel.toUpperCase()} rules
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "status",
        header: "Participation & Status",
        meta: { label: "Participation & Status" },
        cell: ({ row }) => {
          const contest = row.original;
          const meta = CONTEST_STATUS_META[contest.status];
          const pct =
            contest.enrolledCount > 0
              ? Math.min(100, Math.round((contest.activeCount / contest.enrolledCount) * 100))
              : 0;
          return (
            <div className="flex min-w-[160px] items-center gap-3 pr-2">
              <div className="flex min-w-[96px] flex-col gap-1">
                <DotPill tone={meta.tone} dot={false} label={meta.label} className="w-fit whitespace-nowrap py-0.5" />
                {contest.status === "live" ? (
                  <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                    {contest.activeCount}/{contest.enrolledCount} active
                  </span>
                ) : contest.status === "ended" ? (
                  <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                    {contest.activeCount}/{contest.enrolledCount} attended
                  </span>
                ) : (
                  <span className="text-[11px] text-muted-foreground">{meta.shortSubtext}</span>
                )}
              </div>
              {(contest.status === "live" || contest.status === "ended") && (
                <ProgressRing
                  label="Participation"
                  value={pct}
                  color={contest.status === "live" ? "var(--color-ring-live)" : "var(--color-ring-brand)"}
                  trackColor={contest.status === "live" ? "var(--color-ring-live-track)" : "var(--color-ring-brand-track)"}
                />
              )}
            </div>
          );
        },
      },
      {
        id: "proctoring",
        accessorFn: (row) => row.proctoringPreset,
        header: "Proctoring & Integrity",
        meta: { label: "Proctoring & Integrity" },
        cell: ({ row }) => {
          const contest = row.original;
          return (
            <div className="flex min-w-[175px] flex-col gap-1 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground" title={contest.proctoringPreset}>
                <ShieldCheck className="size-3.5 shrink-0 text-brand" />
                <span>{contest.proctoringPreset}</span>
              </span>
              {contest.integrityPercent !== null ? (
                <span className="text-[11px] font-medium tabular-nums text-emerald-600">
                  {contest.integrityPercent.toFixed(1)}% clean
                  {contest.flaggedCount > 0 ? ` • ${contest.flaggedCount} flagged` : ""}
                </span>
              ) : (
                <span className="text-[11px] text-muted-foreground">
                  Limit: {contest.tabSwitchLimit} tab warnings
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: "action",
        header: () => <span className="ml-auto block text-right">Actions</span>,
        enableHiding: false,
        cell: ({ row }) => {
          const contest = row.original;
          const monitorUrl = contestMonitorPath(contestsBasePath, contest.slug, contest.id);

          return (
            <TooltipProvider delay={250}>
              <div
                className="flex min-w-[140px] items-center justify-end gap-1.5 whitespace-nowrap"
                onClick={(e) => e.stopPropagation()}
              >
                {contest.status === "live" ? (
                  <Link href={monitorUrl}>
                    <Button
                      size="xs"
                      className="h-8 w-[108px] justify-center gap-1.5 rounded-full bg-emerald-500 px-3 text-xs font-semibold text-white hover:bg-emerald-600 cursor-pointer"
                    >
                      <Activity className="size-3.5" />
                      Live Monitor
                    </Button>
                  </Link>
                ) : contest.status === "draft" && canEditContest ? (
                  <Button
                    type="button"
                    size="xs"
                    className="h-8 w-[108px] justify-center gap-1.5 rounded-full bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-hover cursor-pointer"
                    onClick={() => {
                      void updateStatusMutation
                        .mutateAsync({ slug: contest.slug, status: "upcoming", contestId: contest.id })
                        .then(() => toast.success(`${contest.code} published as upcoming.`))
                        .catch((err) => toast.error(getErrorMessage(err, "Failed to publish contest.")));
                    }}
                  >
                    <CheckCircle2 className="size-3.5" />
                    Publish
                  </Button>
                ) : (
                  <Link href={monitorUrl}>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className={cn(
                        "h-8 w-[108px] justify-center gap-1.5 rounded-full px-3 text-xs font-semibold cursor-pointer",
                        contest.status === "ended"
                          ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                          : "border-brand/25 bg-brand-soft text-brand hover:bg-brand/15",
                      )}
                    >
                      <BarChart3 className="size-3.5" />
                      {contest.status === "ended" ? "Standings" : "Overview"}
                    </Button>
                  </Link>
                )}

                {canEditContest && (
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        contest.status === "draft" || contest.status === "upcoming" ? (
                          <Link
                            href={contestEditPath(contestsBasePath, contest.slug, contest.id)}
                            aria-label={`Edit ${contest.title}`}
                            className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand"
                          />
                        ) : (
                          <button
                            type="button"
                            disabled
                            aria-label={`Edit ${contest.title} (locked)`}
                            className="inline-flex size-8 cursor-not-allowed items-center justify-center rounded-full border border-border bg-muted/30 text-muted-foreground/50"
                          />
                        )
                      }
                    >
                      <Pencil className="size-3.5" />
                    </TooltipTrigger>
                    <TooltipContent>
                      {contest.status === "draft" || contest.status === "upcoming"
                        ? "Edit contest"
                        : "Only draft or upcoming contests can be edited"}
                    </TooltipContent>
                  </Tooltip>
                )}

                {canDeleteContest && (
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(contest)}
                          aria-label={`Delete ${contest.title}`}
                          className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-card text-destructive transition-colors hover:border-destructive/30 hover:bg-destructive/10 cursor-pointer"
                        />
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </TooltipTrigger>
                    <TooltipContent>Delete contest</TooltipContent>
                  </Tooltip>
                )}
              </div>
            </TooltipProvider>
          );
        },
      },
    ],
    [updateStatusMutation, canEditContest, canDeleteContest, contestsBasePath],
  );

  const startIndex = totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, totalCount);

  const tableHeader = (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3.5">
      <div className="flex items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
          <Trophy className="size-4.5" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[15px] font-semibold text-foreground">Contest Catalog</h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-600 dark:bg-muted dark:text-slate-300">
            {totalCount} {totalCount === 1 ? "contest" : "contests"}
          </span>
        </div>
      </div>

      {totalCount > 0 && (
        <span className="text-xs font-medium tabular-nums text-muted-foreground">
          Showing {startIndex}–{endIndex} of {totalCount}
        </span>
      )}
    </div>
  );

  const statusTabs: { value: StatusFilter; label: string }[] = [
    { value: "all", label: `All (${statusCounts.all})` },
    { value: "live", label: `Live Now (${statusCounts.live})` },
    { value: "upcoming", label: `Upcoming (${statusCounts.upcoming})` },
    { value: "draft", label: `Draft (${statusCounts.draft})` },
    { value: "ended", label: `Ended (${statusCounts.ended})` },
  ];

  const toolbarFilters = (
    <div className="flex flex-1 flex-wrap items-center gap-2.5">
      <div className="relative min-w-[240px] flex-1 sm:max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search contests or codes..."
          className="h-9 rounded-full bg-background pl-9 pr-8 text-sm"
        />
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setPage(1);
            }}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {/* Status pure underline tabs */}
      <div
        role="tablist"
        aria-label="Filter contests by status"
        className="inline-flex flex-wrap items-center gap-5 border-b border-border"
      >
        {statusTabs.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 border-b-2 -mb-px px-1 py-2 text-xs transition-colors cursor-pointer",
                active
                  ? "border-brand font-semibold text-brand"
                  : "border-transparent font-medium text-muted-foreground hover:border-border hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Cohort Filter */}
      <Select
        value={cohortFilter}
        onValueChange={(val) => {
          setCohortFilter(val || "all");
          setPage(1);
        }}
        modal={false}
      >
        <SelectTrigger
          className={cn(
            "h-9 min-w-[175px] max-w-[230px] rounded-full px-4 text-sm font-medium justify-between bg-card transition-colors",
            cohortFilter !== "all"
              ? "border-brand/60 bg-brand-tint/30 font-semibold text-brand"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <SelectValue placeholder="All Cohorts">
            {cohortFilter === "all" ? "All Cohorts" : cohortFilter}
          </SelectValue>
        </SelectTrigger>
        <SelectContent align="start" className="min-w-[max(var(--anchor-width),16rem)] w-auto max-w-sm" style={{ maxHeight: "200px" }}>
          <SelectItem value="all">All Cohorts</SelectItem>
          {cohortOptions.map((cohort) => (
            <SelectItem key={cohort} value={cohort}>
              {cohort}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasActiveFilters && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={resetFilters}
          className="h-9 gap-1.5 rounded-full px-3.5 text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <RotateCcw className="size-3.5" />
          Reset
        </Button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-6 pt-2">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-end gap-2.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-[28px]">
              {isAdminConsole ? "Contests" : "Institute Contests"}
            </h1>
            {!isAdminConsole && (
              <span className="mb-0.5 rounded-full border border-brand/20 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                College Portal
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Host timed coding contests, semester lab exams, and inter-batch hackathons with automated proctoring.
          </p>
        </div>

        {canAddContest && (
          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 gap-2 rounded-full px-5 text-[15px] font-semibold cursor-pointer"
                  />
                }
              >
                <Sparkles className="size-4 text-brand" />
                Templates
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={() => router.push(`${contestsBasePath}/new?template=dsa-sprint`)}>
                  DSA Sprint (60 min · ICPC)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push(`${contestsBasePath}/new?template=lab-exam`)}>
                  Lab Exam (90 min · Proctored)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push(`${contestsBasePath}/new?template=hackathon`)}>
                  Hackathon (180 min · Points)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Link href={`${contestsBasePath}/new`}>
              <Button className="h-10 gap-2 rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover cursor-pointer">
                <Plus className="size-4" />
                Create Contest
              </Button>
            </Link>
          </div>
        )}
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
            <Activity className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="text-2xl leading-none font-extrabold tabular-nums text-foreground">
              {metrics.liveCount}
            </div>
            <div className="mt-1 text-sm font-medium text-muted-foreground">
              Live Contests
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand text-white">
            <CalendarClock className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="text-2xl leading-none font-extrabold tabular-nums text-foreground">
              {metrics.upcomingCount}
            </div>
            <div className="mt-1 text-sm font-medium text-muted-foreground">
              Upcoming Scheduled
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white">
            <GraduationCap className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="text-2xl leading-none font-extrabold tabular-nums text-foreground">
              {metrics.totalEnrolled.toLocaleString()}
            </div>
            <div className="mt-1 text-sm font-medium text-muted-foreground">
              Total Enrolled
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white">
              <ShieldCheck className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="text-2xl leading-none font-extrabold tabular-nums text-foreground">
                {metrics.avgIntegrity}%
              </div>
              <div className="mt-1 text-sm font-medium text-muted-foreground">
                Avg Integrity Score
              </div>
            </div>
          </div>
          <ProgressRing
            label="Average integrity"
            value={Number(metrics.avgIntegrity)}
            size={40}
            strokeWidth={4}
            color="var(--color-ring-amber)"
            trackColor="var(--color-ring-amber-track)"
          />
        </div>
      </div>

      {/* Unified Catalog DataTable */}
      <DataTable
        key={pageSize}
        columns={columns}
        data={paginatedContests}
        getRowId={(row) => row.id}
        header={tableHeader}
        showToolbar={true}
        showToolbarSearch={false}
        toolbarActions={toolbarFilters}
        showFilterIndicator={false}
        showPagination={false}
        enableColumnPinning={false}
        enableExport={true}
        exportVisibleOnly={true}
        exportFilename="institute-contests.csv"
        pageSize={pageSize}
        className="rounded-2xl border-border shadow-xs [&_th]:!px-3 [&_td]:!px-3 [&_td]:!py-3.5 [&_th]:!h-11 [&_th]:!text-[11px] [&_th]:!font-semibold [&_th]:!uppercase [&_th]:!tracking-wider [&_th]:!text-muted-foreground"
        headerClassName="bg-brand-tint/75 dark:bg-muted/40 [&_th]:!bg-transparent"
        emptyStateEntityName="contests"
        emptyStateHeading={
          isError
            ? "Failed to load contests"
            : isLoading
              ? "Loading contests..."
              : hasActiveFilters
                ? "No matching contests"
                : "No contests created yet"
        }
        emptyStateDescription={
          isError
            ? getErrorMessage(error, "Could not load contests from the server. Please try again.")
            : isLoading
              ? "Fetching your institute contests..."
              : hasActiveFilters
                ? "Try adjusting your search query, status tab, or cohort filter."
                : "Create your first coding contest or assessment to get started."
        }
        emptyStateActionLabel={
          isError
            ? "Retry"
            : isLoading
              ? undefined
              : hasActiveFilters
                ? "Clear Filters"
                : canAddContest
                  ? "Create Contest"
                  : undefined
        }
        onEmptyStateAction={
          isError
            ? () => refetch()
            : isLoading
              ? undefined
              : hasActiveFilters
                ? resetFilters
                : canAddContest
                  ? () => router.push(`${contestsBasePath}/new`)
                  : undefined
        }
        onRowClick={(row) => router.push(contestMonitorPath(contestsBasePath, row.slug, row.id))}
        renderMobileItem={(contest) => {
          const meta = CONTEST_STATUS_META[contest.status];
          return (
            <div
              onClick={() => router.push(contestMonitorPath(contestsBasePath, contest.slug, contest.id))}
              className="flex flex-col gap-3 rounded-xl border border-border/80 bg-card p-4 transition-colors hover:border-brand/40 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-slate-200/90 bg-slate-100/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                    {contest.code}
                  </span>
                  <span className="rounded-md bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand">
                    {contest.categoryLabel}
                  </span>
                </div>
                <DotPill tone={meta.tone} dot={false} label={meta.label} className="py-0.5" />
              </div>

              <div>
                <h3 className="text-sm font-semibold text-foreground">{contest.title}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {contest.cohortName} •{" "}
                  {formatLocalScheduleSummary(contest.startIso, contest.endIso, contest.scheduleSummary)}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
                <span>
                  {contest.problemsCount} problems • {contest.durationMinutes} mins
                </span>
                <span className="font-semibold text-brand">Open Monitor →</span>
              </div>
            </div>
          );
        }}
      />

      {totalCount > 0 && (totalPages > 1 || pageSize !== DEFAULT_PAGE_SIZE) && (
        <PaginationBar
          page={safePage}
          totalPages={totalPages}
          pageSize={pageSize}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          hrefForPage={hrefForPage}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          ariaLabel="Contests pages"
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteContestMutation.isPending) setDeleteTarget(null);
        }}
        variant="danger"
        title={deleteTarget ? `Delete "${deleteTarget.title}"?` : "Delete contest?"}
        description="This will remove the contest from your institute catalog. Participants will no longer see it."
        confirmText="Delete Contest"
        loading={deleteContestMutation.isPending}
        closeOnConfirm={false}
        onConfirm={() => {
          if (!deleteTarget || deleteContestMutation.isPending) return;
          const target = deleteTarget;
          void deleteContestMutation
            .mutateAsync({ slug: target.slug, contestId: target.id })
            .then(() => {
              setDeleteTarget(null);
              toast.success(`Deleted ${target.code} (${target.title}).`);
            })
            .catch((err) => {
              toast.error(getErrorMessage(err, "Failed to delete contest."));
            });
        }}
      />
    </div>
  );
}
