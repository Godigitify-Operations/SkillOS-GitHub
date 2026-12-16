"use client";

import type { ReactNode } from "react";
import { BookOpen, Building2, Trophy, Users } from "lucide-react";
import { StatTile } from "@/components/shared/stat-tile";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminInstitutesSummary } from "@/features/admin-institutes/data/queries";
import { useAdminLearnerStats } from "@/features/admin-learners/data/queries";
import { useInstituteContests } from "@/features/institute-contests/hooks/use-institute-contests";
import { useInstituteCoursesTable } from "@/features/institute-courses/hooks/use-institute-courses";
import { useProgrammesTable } from "@/features/programmes/hooks/use-programmes";
import { LIVE_CONTESTS_PARAMS } from "./contests-card";

/*
 * One component per tile, each mounted only when the user holds that tile's menu (see
 * AdminDashboardPage). A tile that isn't mounted never fires its request, so a role without a grant
 * sees fewer tiles rather than a 403 error. The contests and institutes tiles share query keys with
 * their cards below, so React Query fetches each once.
 */

/** One row is all a list endpoint needs to report its `totalCount`. */
const COUNT_ONLY = { page: 1, pageSize: 1 } as const;

interface TileQuery {
  isPending: boolean;
  isError: boolean;
}

/** A tile's value while its query is in flight or failed: a placeholder bar, or a dash. */
function tileValue(query: TileQuery, value: () => ReactNode): ReactNode {
  if (query.isPending) return <Skeleton className="my-1 h-6 w-16" />;
  if (query.isError) return "—";
  return value();
}

function addedThisMonth(count: number, noun = ""): string {
  return count > 0 ? `+${count.toLocaleString()} ${noun}this month` : "None added this month";
}

export function InstitutesTile() {
  const query = useAdminInstitutesSummary();
  return (
    <StatTile
      icon={Building2}
      tone="info"
      label="Institutes"
      value={tileValue(query, () => query.data!.total.toLocaleString())}
      hint={query.data && addedThisMonth(query.data.addedThisMonth)}
    />
  );
}

export function StudentsTile() {
  const query = useAdminLearnerStats();
  return (
    <StatTile
      icon={Users}
      tone="positive"
      label="Students"
      value={tileValue(query, () => query.data!.total.toLocaleString())}
      hint={query.data && addedThisMonth(query.data.addedThisMonth, "registered ")}
    />
  );
}

/** Programmes and courses are separate grants; the tile shows whichever of the two the user holds. */
export function CatalogTile({ programmes: showProgrammes, courses: showCourses }: { programmes: boolean; courses: boolean }) {
  const programmes = useProgrammesTable(COUNT_ONLY, { enabled: showProgrammes });
  const courses = useInstituteCoursesTable(COUNT_ONLY, { enabled: showCourses });

  const parts: Array<TileQuery & { label: string; total?: number }> = [];
  if (showProgrammes) parts.push({ label: "Programmes", isPending: programmes.isPending, isError: programmes.isError, total: programmes.data?.totalCount });
  if (showCourses) parts.push({ label: "Courses", isPending: courses.isPending, isError: courses.isError, total: courses.data?.totalCount });

  const combined = {
    isPending: parts.some((p) => p.isPending),
    isError: parts.some((p) => p.isError),
  };

  return (
    <StatTile
      icon={BookOpen}
      tone="accent"
      label={parts.map((p) => p.label).join(" · ")}
      value={tileValue(combined, () => parts.map((p) => (p.total ?? 0).toLocaleString()).join(" · "))}
      hint={!combined.isPending && !combined.isError ? "Active curriculum" : undefined}
    />
  );
}

export function LiveContestsTile() {
  const contests = useInstituteContests(LIVE_CONTESTS_PARAMS);
  const query = { isPending: contests.isLoading, isError: contests.isError };
  return (
    <StatTile
      icon={Trophy}
      tone="warning"
      label="Live contests"
      value={tileValue(query, () => contests.summary.liveCount.toLocaleString())}
      hint={!query.isPending && !query.isError && `${contests.summary.liveParticipants.toLocaleString()} participants`}
    />
  );
}
