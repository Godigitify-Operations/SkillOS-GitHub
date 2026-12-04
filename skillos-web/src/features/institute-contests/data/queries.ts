"use client";

import { useSyncExternalStore } from "react";
import { CONTEST_STATUS_META, PROBLEM_BANK_PRESETS } from "./mock-contests";
import type {
  ContestIntegrityAlert,
  ContestLeaderboardRow,
  ContestStatus,
  ContestSubmissionRow,
  InstituteContest,
} from "../types/contest";

/**
 * Single data-access seam for Institute Contests.
 *
 * Currently backed by local preview fixtures (`mock-contests.ts`) while the
 * `/api/institute/contests` backend endpoints are being built. Switching to
 * `services/institute-contests-api.ts` + TanStack Query only requires updating this file.
 */

let contestsState: InstituteContest[] = [];
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return contestsState;
}

function getServerSnapshot() {
  return [];
}

export { CONTEST_STATUS_META, PROBLEM_BANK_PRESETS };

export function createInstituteContestEntry(contest: InstituteContest) {
  contestsState = [contest, ...contestsState];
  emitChange();
}

export function updateInstituteContestStatus(slug: string, status: ContestStatus) {
  contestsState = contestsState.map((item) =>
    item.slug === slug
      ? {
          ...item,
          status,
          scheduleSummary:
            status === "ended"
              ? "Ended (Preview)"
              : status === "live"
                ? "Live Now (Preview)"
                : item.scheduleSummary,
        }
      : item,
  );
  emitChange();
}

export function extendInstituteContestDuration(slug: string, extraMinutes: number) {
  contestsState = contestsState.map((item) =>
    item.slug === slug
      ? { ...item, durationMinutes: item.durationMinutes + extraMinutes }
      : item,
  );
  emitChange();
}

export function useInstituteContests(): InstituteContest[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useInstituteContestBySlug(slug: string): InstituteContest | undefined {
  const contests = useInstituteContests();
  return contests.find((c) => c.slug === slug);
}

export function useContestMonitorData(): {
  leaderboardRows: ContestLeaderboardRow[];
  submissions: ContestSubmissionRow[];
  initialAlerts: ContestIntegrityAlert[];
} {
  return {
    leaderboardRows: [],
    submissions: [],
    initialAlerts: [],
  };
}
