"use client";

import { useSyncExternalStore } from "react";
import { INITIAL_INSTITUTE_CONTESTS } from "../data/mock-contests";
import type { ContestStatus, InstituteContest } from "../types/contest";

let contestsState: InstituteContest[] = INITIAL_INSTITUTE_CONTESTS;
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
  return INITIAL_INSTITUTE_CONTESTS;
}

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
              ? "Ended by Administrator"
              : status === "live"
                ? "Live Now • Proctoring Active"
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
