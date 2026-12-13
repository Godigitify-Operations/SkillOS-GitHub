"use client";

import Link from "next/link";
import { Trophy } from "lucide-react";
import { StatusPill } from "@/components/shared/status-pill";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { useInstituteContests } from "@/features/institute-contests/hooks/use-institute-contests";
import type { InstituteContest } from "@/features/institute-contests/types/contest";
import { ADMIN_CONTESTS_PATH, contestMonitorPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { CardQueryState, CARD_LINK_CLASS, DashboardCard } from "./dashboard-card";

/** How many contests the card lists. */
const NEXT_COUNT = 3;

/**
 * Shared with the Live contests tile so React Query serves both from one request. The list's
 * `summary` carries platform-wide counts whatever the filter, so this one call feeds the split bar too.
 */
export const LIVE_CONTESTS_PARAMS = { status: "live", sort: "startAt", page: 1, pageSize: NEXT_COUNT } as const;

/** Ordered by start time on the server, so the soonest are on the first page however many exist. */
const UPCOMING_CONTESTS_PARAMS = { status: "upcoming", sort: "startAt", page: 1, pageSize: NEXT_COUNT } as const;

const SEGMENTS = [
  { key: "liveCount", label: "Live", bar: "bg-brand-accent" },
  { key: "upcomingCount", label: "Scheduled", bar: "bg-brand" },
  { key: "endedCount", label: "Ended", bar: "bg-slate-400" },
] as const;

function contestWhen(contest: InstituteContest): string {
  if (contest.status === "live") {
    return `${contest.activeCount.toLocaleString()} active · ${contest.enrolledCount.toLocaleString()} enrolled`;
  }
  // Worded without "starts": an upcoming contest whose start time has passed (not yet moved to live)
  // still belongs in this list, matching the Scheduled count in the bar above.
  return `Scheduled for ${new Date(contest.startIso).toLocaleString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

/** Live / scheduled / ended split, then the next contests to watch — live first, then soonest to start. */
export function ContestsCard() {
  const live = useInstituteContests(LIVE_CONTESTS_PARAMS);
  const upcoming = useInstituteContests(UPCOMING_CONTESTS_PARAMS);

  const summary = live.summary;
  const total = summary.liveCount + summary.upcomingCount + summary.endedCount;
  const next = [...live.contests, ...upcoming.contests].slice(0, NEXT_COUNT);

  return (
    <DashboardCard
      title="Contests"
      action={
        <Link href={ADMIN_CONTESTS_PATH} className={CARD_LINK_CLASS}>
          View all
        </Link>
      }
      bodyClassName="gap-4"
    >
      <CardQueryState
        isPending={live.isLoading || upcoming.isLoading}
        isError={live.isError || upcoming.isError}
        what="contests"
        onRetry={() => {
          live.refetch();
          upcoming.refetch();
        }}
        skeletonClassName="h-64"
      >
        {total > 0 && (
          <div aria-hidden="true" className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-muted">
            {SEGMENTS.map((s) =>
              summary[s.key] > 0 ? <div key={s.key} className={s.bar} style={{ flexGrow: summary[s.key] }} /> : null,
            )}
          </div>
        )}
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {SEGMENTS.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span aria-hidden="true" className={cn("size-2 rounded-full", s.bar)} />
              {s.label} <span className="font-semibold text-foreground">{summary[s.key]}</span>
            </li>
          ))}
        </ul>

        {next.length === 0 ? (
          <Empty className="rounded-xl border border-border bg-muted/40 py-8">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Trophy />
              </EmptyMedia>
              <EmptyTitle>No live or scheduled contests</EmptyTitle>
              <EmptyDescription>Contests appear here once they are scheduled.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {next.map((contest) => {
              const isLive = contest.status === "live";
              return (
                <li key={contest.id}>
                  <Link
                    href={contestMonitorPath(ADMIN_CONTESTS_PATH, contest.slug, contest.id)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl p-3 transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
                      isLive ? "bg-orange-50 hover:bg-orange-100/70" : "border border-border hover:bg-muted/50",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-foreground">{contest.title}</p>
                      <p className="text-xs text-muted-foreground">{contestWhen(contest)}</p>
                    </div>
                    <StatusPill tone={isLive ? "warning" : "info"} label={isLive ? "Live" : "Scheduled"} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </CardQueryState>
    </DashboardCard>
  );
}
