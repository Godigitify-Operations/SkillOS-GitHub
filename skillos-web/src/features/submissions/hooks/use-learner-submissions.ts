"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import type { SubmissionDetail, SubmissionsOverview } from "../data/types";

/**
 * The learner's labs and assignments.
 *
 * The API does not expose learner submission endpoints yet. Resolve to `null` so the screens can
 * show an unavailable state instead of presenting invented grades, deadlines, and course data.
 */
export function useLearnerSubmissionsQuery() {
  return useQuery({
    queryKey: queryKeys.learnerSubmissions.overview(),
    queryFn: async (): Promise<SubmissionsOverview | null> => null,
    staleTime: 30_000,
  });
}

export function useLearnerSubmissionQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.learnerSubmissions.detail(id),
    queryFn: async (): Promise<SubmissionDetail | null> => null,
    staleTime: 30_000,
  });
}
