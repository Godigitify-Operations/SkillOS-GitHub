"use client";

import Link from "next/link";
import { StatusPill } from "@/components/shared/status-pill";
import { useInstituteContests } from "@/features/institute-contests/hooks/use-institute-contests";
import type { InstituteContest } from "@/features/institute-contests/types/contest";
import { ADMIN_CONTESTS_PATH, contestMonitorPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { CardQueryState, CARD_LINK_CLASS, DashboardCard } from "./dashboard-card";

/** How many contests the card lists. */
const NEXT_COUNT = 3;

/**
 * Shared with the Live contests tile so React Query serves both from one request. The list's
 * `summary` carries platform-wide counts whatever the filter, so this one call feeds the donut too.
 */
export const LIVE_CONTESTS_PARAMS = { status: "live", sort: "startAt", page: 1, pageSize: NEXT_COUNT } as const;

/** Ordered by start time on the server, so the soonest are on the first page however many exist. */
const UPCOMING_CONTESTS_PARAMS = { status: "upcoming", sort: "startAt", page: 1, pageSize: NEXT_COUNT } as const;

const SEGMENTS = [
  { key: "liveCount", label: "Live", dot: "bg-brand-accent", strokeColor: "var(--brand-accent)" },
  { key: "upcomingCount", label: "Scheduled", dot: "bg-brand", strokeColor: "var(--brand)" },
  { key: "endedCount", label: "Ended", dot: "bg-muted-foreground", strokeColor: "var(--muted-foreground)" },
] as const;

const DONUT_SIZE = 152;
const DONUT_STROKE = 14;
const DONUT_RADIUS = (DONUT_SIZE - DONUT_STROKE) / 2;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
/** Arc-length gap between segments. Flat caps keep short segments from overlapping. */
const DONUT_GAP = DONUT_STROKE + 6;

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

interface ContestsSummary {
  liveCount: number;
  upcomingCount: number;
  endedCount: number;
}

function ContestsDonut({ summary, centered }: { summary: ContestsSummary; centered: boolean }) {
  const total = summary.liveCount + summary.upcomingCount + summary.endedCount;
  const nonZeroSegments = SEGMENTS.filter((s) => summary[s.key] > 0);
  const hasMultipleSegments = nonZeroSegments.length > 1;
  const center = DONUT_SIZE / 2;

  let cumulativeFraction = 0;
  const arcs =
    total > 0
      ? nonZeroSegments.map((s) => {
          const value = summary[s.key];
          const fraction = value / total;
          const dash = hasMultipleSegments
            ? Math.max(0, fraction * DONUT_CIRCUMFERENCE - DONUT_GAP)
            : DONUT_CIRCUMFERENCE;
          const offset = hasMultipleSegments ? -(cumulativeFraction * DONUT_CIRCUMFERENCE + DONUT_GAP / 2) : 0;
          cumulativeFraction += fraction;

          return (
            <circle
              key={s.key}
              cx={center}
              cy={center}
              r={DONUT_RADIUS}
              fill="none"
              stroke={s.strokeColor}
              strokeWidth={DONUT_STROKE}
              strokeLinecap="butt"
              strokeDasharray={`${dash} ${DONUT_CIRCUMFERENCE}`}
              strokeDashoffset={offset}
              opacity={1}
            />
          );
        })
      : null;

  return (
    <figure
      role="img"
      aria-label={`${total} total contests: ${summary.liveCount} live, ${summary.upcomingCount} scheduled, ${summary.endedCount} ended`}
      className={cn(
        "m-0 flex min-w-0 flex-col items-center gap-4",
        centered && "my-auto",
      )}
    >
      <div
        style={{ width: DONUT_SIZE, height: DONUT_SIZE }}
        className="relative flex shrink-0 items-center justify-center"
        aria-hidden="true"
      >
        <svg viewBox={`0 0 ${DONUT_SIZE} ${DONUT_SIZE}`} className="size-full -rotate-90 overflow-visible">
          <circle
            cx={center}
            cy={center}
            r={DONUT_RADIUS}
            fill="none"
            stroke="var(--border)"
            strokeWidth={DONUT_STROKE}
            opacity={0.6}
          />
          {arcs}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center leading-none">
          <span className="text-2xl font-extrabold tracking-tight text-foreground tabular-nums">{total}</span>
          <span className="mt-1 text-[11px] font-medium text-muted-foreground">
            Total
          </span>
        </div>
      </div>

      <ul aria-hidden="true" className="grid w-full grid-cols-3 gap-2 text-xs">
        {SEGMENTS.map((s) => {
          const count = summary[s.key];
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <li
              key={s.key}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-xl border border-border/60 px-2 py-2 text-center transition-colors",
                "bg-muted/25",
              )}
            >
              <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className={cn("size-2 shrink-0 rounded-full", s.dot)} />
                <span className="truncate">{s.label}</span>
              </span>
              <span className="flex items-baseline gap-1 tabular-nums">
                <span className="text-sm font-bold text-foreground">{count}</span>
                {total > 0 && <span className="text-[10px] text-muted-foreground">{pct}%</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

/** Live / scheduled / ended split, then the next contests to watch — live first, then soonest to start. */
export function ContestsCard() {
  const live = useInstituteContests(LIVE_CONTESTS_PARAMS);
  const upcoming = useInstituteContests(UPCOMING_CONTESTS_PARAMS);

  const summary = live.summary;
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
        {next.length === 0 ? (
          <div className="flex flex-col items-center gap-4">
            <ContestsDonut summary={summary} centered />
            <p className="text-sm text-muted-foreground">No live or upcoming contests.</p>
          </div>
        ) : (
          <ContestsDonut summary={summary} centered={false} />
        )}

        {next.length > 0 && (
          <ul className="flex flex-col gap-2.5">
            {next.map((contest) => {
              const isLive = contest.status === "live";
              return (
                <li key={contest.id}>
                  <Link
                    href={contestMonitorPath(ADMIN_CONTESTS_PATH, contest.slug, contest.id)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl p-3 transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
                      isLive ? "bg-status-warning-soft hover:bg-status-warning-soft/80" : "border border-border hover:bg-muted/50",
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
