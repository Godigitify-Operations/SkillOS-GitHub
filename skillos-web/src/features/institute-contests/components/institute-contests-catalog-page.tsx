"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  GraduationCap,
  Layers,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { DataTable, type ColumnDef } from "@/components/ui/data-table";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { DotPill } from "@/components/shared/status-pill";
import { Button } from "@/components/ui/button";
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
import { INSTITUTE_CONTESTS_PATH, instituteContestMonitorPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { CONTEST_STATUS_META } from "../data/mock-contests";
import { updateInstituteContestStatus, useInstituteContests } from "../hooks/use-institute-contests";
import type { ContestStatus, InstituteContest } from "../types/contest";

type StatusFilter = "all" | ContestStatus;

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
const DEFAULT_PAGE_SIZE = 10;

const CATEGORY_BADGE_STYLE: Record<InstituteContest["category"], string> = {
  sprint: "bg-[#ECF1FE] text-[#3346C9]",
  exam: "bg-[#F3E8FF] text-[#7E22CE]",
  hackathon: "bg-[#FEF3C7] text-[#B45309]",
  lab: "bg-[#ECFEFF] text-[#0E7490]",
  sql: "bg-[#CCFBF1] text-[#0F766E]",
  placement: "bg-[#FFE4E6] text-[#BE123C]",
};

function CircularProgress({
  percent,
  size = 34,
  strokeWidth = 3.5,
  color = "#10B981",
  trackColor = "#D1FAE5",
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-[9px] font-bold tabular-nums text-[#16163A]">
        {Math.round(clamped)}%
      </span>
    </div>
  );
}

function hrefForPage(page: number): string {
  return `${INSTITUTE_CONTESTS_PATH}?page=${page}`;
}

export function InstituteContestsCatalogPage() {
  const router = useRouter();
  const contests = useInstituteContests();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [cohortFilter, setCohortFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  const cohortOptions = useMemo(
    () => Array.from(new Set(contests.map((c) => c.cohortName))),
    [contests],
  );

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: contests.length,
      live: 0,
      upcoming: 0,
      draft: 0,
      ended: 0,
    };
    for (const contest of contests) {
      counts[contest.status] += 1;
    }
    return counts;
  }, [contests]);

  const metrics = useMemo(() => {
    const live = contests.filter((c) => c.status === "live");
    const liveParticipants = live.reduce((sum, c) => sum + c.activeCount, 0);
    const totalEnrolled = contests.reduce((sum, c) => sum + c.enrolledCount, 0);
    const integritySamples = contests.filter((c) => c.integrityPercent !== null);
    const avgIntegrity =
      integritySamples.length > 0
        ? integritySamples.reduce((sum, c) => sum + (c.integrityPercent ?? 0), 0) /
          integritySamples.length
        : 100;
    const nextUpcoming = contests.find((c) => c.status === "upcoming");
    return {
      liveCount: live.length,
      liveParticipants,
      upcomingCount: statusCounts.upcoming,
      nextUpcomingTitle: nextUpcoming ? nextUpcoming.title : "None queued",
      totalEnrolled,
      cohortCount: cohortOptions.length,
      avgIntegrity: avgIntegrity.toFixed(1),
    };
  }, [contests, cohortOptions.length, statusCounts.upcoming]);

  const filteredContests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contests.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (cohortFilter !== "all" && c.cohortName !== cohortFilter) return false;
      if (q) {
        const matches =
          c.title.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.cohortName.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [contests, search, statusFilter, cohortFilter]);

  const totalCount = filteredContests.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedContests = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredContests.slice(start, start + pageSize);
  }, [filteredContests, safePage, pageSize]);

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
                <span className="inline-flex items-center rounded-md border border-[#E2E4F0] bg-[#F7F8FE] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#16163A]">
                  {contest.code}
                </span>
                <span
                  className={cn(
                    "rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                    CATEGORY_BADGE_STYLE[contest.category] ?? "bg-[#ECF1FE] text-[#3346C9]",
                  )}
                >
                  {contest.categoryLabel}
                </span>
              </div>
              <Link
                href={instituteContestMonitorPath(contest.slug)}
                onClick={(e) => e.stopPropagation()}
                className="truncate text-[13.5px] font-semibold text-[#16163A] transition-colors hover:text-[#3346C9]"
                title={contest.title}
              >
                {contest.title}
              </Link>
              <span className="inline-flex items-center gap-1 truncate text-xs text-[#5B5F7A]">
                <Clock className="size-3 shrink-0" />
                <span className="truncate">{contest.scheduleSummary}</span>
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
              <span className="truncate text-xs font-medium text-[#16163A]" title={contest.cohortName}>
                {contest.cohortName}
              </span>
              <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#F7F8FE] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[#5B5F7A]">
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
              <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-[#16163A]">
                <Layers className="size-3.5 text-[#3346C9]" />
                {contest.problemsCount} {contest.problemsCount === 1 ? "Problem" : "Problems"} • {contest.totalPoints} pts
              </span>
              <span className="text-[11px] tabular-nums text-[#5B5F7A]">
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
                <DotPill tone={meta.tone} label={meta.label} className="w-fit whitespace-nowrap py-0.5" />
                {contest.status === "live" ? (
                  <span className="text-[11px] font-medium tabular-nums text-[#5B5F7A]">
                    {contest.activeCount}/{contest.enrolledCount} active
                  </span>
                ) : contest.status === "ended" ? (
                  <span className="text-[11px] font-medium tabular-nums text-[#5B5F7A]">
                    {contest.activeCount}/{contest.enrolledCount} attended
                  </span>
                ) : (
                  <span className="text-[11px] text-[#5B5F7A]">{meta.shortSubtext}</span>
                )}
              </div>
              {(contest.status === "live" || contest.status === "ended") && (
                <CircularProgress
                  percent={pct}
                  color={contest.status === "live" ? "#10B981" : "#3346C9"}
                  trackColor={contest.status === "live" ? "#D1FAE5" : "#E0E7FF"}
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
            <div className="flex min-w-[145px] max-w-[175px] flex-col gap-1 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#16163A]" title={contest.proctoringPreset}>
                <ShieldCheck className="size-3.5 shrink-0 text-[#3346C9]" />
                <span className="truncate">{contest.proctoringPreset}</span>
              </span>
              {contest.integrityPercent !== null ? (
                <span className="text-[11px] font-medium tabular-nums text-[#059669]">
                  {contest.integrityPercent.toFixed(1)}% clean
                  {contest.flaggedCount > 0 ? ` • ${contest.flaggedCount} flagged` : ""}
                </span>
              ) : (
                <span className="text-[11px] text-[#5B5F7A]">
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
          const monitorUrl = instituteContestMonitorPath(contest.slug);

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
                      className="h-8 w-[108px] justify-center gap-1.5 rounded-md bg-[#10B981] px-2.5 text-xs font-semibold text-white hover:bg-[#059669] cursor-pointer"
                    >
                      <Activity className="size-3.5" />
                      Live Monitor
                    </Button>
                  </Link>
                ) : contest.status === "draft" ? (
                  <Button
                    type="button"
                    size="xs"
                    className="h-8 w-[108px] justify-center gap-1.5 rounded-md bg-[#3346C9] px-2.5 text-xs font-semibold text-white hover:bg-[#2838A6] cursor-pointer"
                    onClick={() => {
                      updateInstituteContestStatus(contest.slug, "upcoming");
                      toast.success(`${contest.code} published to cohort schedule.`);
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
                        "h-8 w-[108px] justify-center gap-1.5 rounded-md px-2.5 text-xs font-semibold cursor-pointer",
                        contest.status === "ended"
                          ? "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] hover:bg-[#FEF3C7]"
                          : "border-[#DCE3FD] bg-[#ECF1FE]/75 text-[#3346C9] hover:bg-[#DCE3FD]",
                      )}
                    >
                      <BarChart3 className="size-3.5" />
                      {contest.status === "ended" ? "Standings" : "Overview"}
                    </Button>
                  </Link>
                )}

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Link
                        href={monitorUrl}
                        aria-label={`Open ${contest.title}`}
                        className="inline-flex size-8 items-center justify-center rounded-md border border-[#E2E4F0] bg-[#F7F8FE] text-[#5B5F7A] transition-colors hover:border-[#3346C9]/50 hover:bg-[#ECF1FE] hover:text-[#3346C9]"
                      />
                    }
                  >
                    <Eye className="size-3.5" />
                  </TooltipTrigger>
                  <TooltipContent>Open contest workspace</TooltipContent>
                </Tooltip>
              </div>
            </TooltipProvider>
          );
        },
      },
    ],
    [],
  );

  const startIndex = totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, totalCount);

  const tableHeader = (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3.5">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
          <Trophy className="size-4" />
        </div>
        <div className="flex items-center gap-2">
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
      <div className="relative min-w-[205px] flex-1 sm:max-w-[235px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search contests or codes..."
          className="h-9 rounded-lg bg-background pl-8.5 pr-8 text-xs sm:text-sm"
        />
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setPage(1);
            }}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {/* Status segmented filter bar */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-border/80 bg-muted/60 p-1">
        {statusTabs.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-all cursor-pointer",
                active
                  ? "bg-card font-semibold text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.value === "live" && (
                <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              )}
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
      >
        <SelectTrigger
          className={cn(
            "h-9 min-w-[175px] max-w-[230px] rounded-xl text-xs font-medium justify-between bg-background transition-colors",
            cohortFilter !== "all"
              ? "border-brand/60 bg-brand/5 font-semibold text-brand"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <SelectValue placeholder="All Cohorts">
            {cohortFilter === "all" ? "All Cohorts" : cohortFilter}
          </SelectValue>
        </SelectTrigger>
        <SelectContent align="start" className="min-w-[max(var(--anchor-width),16rem)] w-auto max-w-sm">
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
          className="h-9 gap-1.5 rounded-xl px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <RotateCcw className="size-3.5" />
          Reset
        </Button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-5 pt-2">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
              Institute Contests
            </h1>
            <span className="rounded-full border border-brand/20 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
              College Portal
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Host timed coding contests, semester lab exams, and inter-batch hackathons with automated proctoring.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            type="button"
            variant="outline"
            className="h-10 gap-2 rounded-md border-[#DCE3FD] bg-[#F7F8FE] px-3.5 text-sm font-medium text-[#16163A] hover:bg-[#ECF1FE] cursor-pointer"
            onClick={() => toast.info("Preset templates (DSA Sprint, Lab Exam, Hackathon) are available in Create Contest.")}
          >
            <Sparkles className="size-4 text-[#3346C9]" />
            Templates
          </Button>
          <Link href={`${INSTITUTE_CONTESTS_PATH}/new`}>
            <Button className="h-10 gap-2 rounded-md bg-[#3346C9] px-4.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#2838A6] cursor-pointer">
              <Plus className="size-4" />
              Create Contest
            </Button>
          </Link>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-between rounded-[18px] border border-[#A7F3D0] bg-gradient-to-br from-[#ECFDF5] via-[#F4FDF9] to-white p-5 shadow-[0px_4px_16px_0px_rgba(16,185,129,0.08)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
              Live Contests
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#10B981] text-white shadow-xs">
              <Activity className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[38px] items-center gap-2.5">
            <span className="text-2xl font-bold tabular-nums text-[#16163A]">
              {metrics.liveCount}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#059669] ring-1 ring-[#A7F3D0]">
              <span className="size-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
              {metrics.liveParticipants} active
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#047857]/80">Proctoring engine active</p>
        </div>

        <div className="flex flex-col justify-between rounded-[18px] border border-[#DCE3FD] bg-gradient-to-br from-[#EEF2FF] via-[#F7F9FF] to-white p-5 shadow-[0px_4px_16px_0px_rgba(51,70,201,0.08)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#3346C9]">
              Upcoming Scheduled
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#3346C9] text-white shadow-xs">
              <CalendarClock className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[38px] items-center gap-2.5">
            <span className="text-2xl font-bold tabular-nums text-[#16163A]">
              {metrics.upcomingCount}
            </span>
            <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#3346C9] ring-1 ring-[#DCE3FD]">
              On schedule
            </span>
          </div>
          <p className="mt-1.5 truncate text-xs text-[#5B5F7A]" title={metrics.nextUpcomingTitle}>
            Next: {metrics.nextUpcomingTitle}
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-[18px] border border-[#DDD6FE] bg-gradient-to-br from-[#F5F3FF] via-[#FAF8FF] to-white p-5 shadow-[0px_4px_16px_0px_rgba(109,40,217,0.08)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6D28D9]">
              Total Enrolled
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#6D28D9] text-white shadow-xs">
              <GraduationCap className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[38px] items-center gap-2.5">
            <span className="text-2xl font-bold tabular-nums text-[#16163A]">
              {metrics.totalEnrolled.toLocaleString()}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#5B5F7A]">
            Across {metrics.cohortCount} institute cohorts
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-[18px] border border-[#FDE68A] bg-gradient-to-br from-[#FFFBEB] via-[#FFFDF5] to-white p-5 shadow-[0px_4px_16px_0px_rgba(245,158,11,0.08)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
              Avg Integrity Score
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#F59E0B] text-white shadow-xs">
              <ShieldCheck className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums text-[#16163A]">
                {metrics.avgIntegrity}%
              </span>
              <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#059669]">
                High Integrity
              </span>
            </div>
            <CircularProgress
              percent={Number(metrics.avgIntegrity)}
              size={38}
              strokeWidth={4}
              color="#F59E0B"
              trackColor="#FEF3C7"
            />
          </div>
          <p className="mt-1.5 text-xs text-[#5B5F7A]">
            Automated plagiarism &amp; tab checks
          </p>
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
        className="rounded-[18px] border-[#EDEBF8] shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)] [&_th]:!px-3 [&_td]:!px-3 [&_td]:!py-3.5 [&_th]:!h-11 [&_th]:!text-[11px] [&_th]:!font-semibold [&_th]:!uppercase [&_th]:!tracking-wider [&_th]:!text-[#3F4670]"
        headerClassName="bg-[#EEF2FF]/75 dark:bg-muted/40 [&_th]:!bg-transparent"
        emptyStateEntityName="contests"
        emptyStateHeading={hasActiveFilters ? "No matching contests" : "No contests created yet"}
        emptyStateDescription={
          hasActiveFilters
            ? "Try adjusting your search query, status tab, or cohort filter."
            : "Create your first coding contest or semester exam to get started."
        }
        emptyStateActionLabel={hasActiveFilters ? "Clear Filters" : "Create Contest"}
        onEmptyStateAction={
          hasActiveFilters ? resetFilters : () => router.push(`${INSTITUTE_CONTESTS_PATH}/new`)
        }
        onRowClick={(row) => router.push(instituteContestMonitorPath(row.slug))}
        renderMobileItem={(contest) => {
          const meta = CONTEST_STATUS_META[contest.status];
          return (
            <div
              onClick={() => router.push(instituteContestMonitorPath(contest.slug))}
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
                <DotPill tone={meta.tone} label={meta.label} className="py-0.5" />
              </div>

              <div>
                <h3 className="text-sm font-semibold text-foreground">{contest.title}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {contest.cohortName} • {contest.scheduleSummary}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
                <span>
                  {contest.problemsCount} problems • {contest.durationMinutes}m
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
    </div>
  );
}
