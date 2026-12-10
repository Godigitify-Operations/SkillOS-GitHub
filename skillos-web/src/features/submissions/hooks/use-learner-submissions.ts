"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { getMockSubmissionDetail, getMockSubmissionsOverview } from "../data/mock-submissions";

/**
 * The learner's labs and assignments.
 *
 * MOCK: the backend has no student submission model yet, so these resolve from
 * `data/mock-submissions.ts`. When the learner endpoints land, swap each `queryFn` for the `api.*`
 * call (see `use-learner-contests.ts` for the pattern) — the keys and return shapes stay.
 */
export function useLearnerSubmissionsQuery() {
  return useQuery({
    queryKey: queryKeys.learnerSubmissions.overview(),
    queryFn: async () => getMockSubmissionsOverview(),
    staleTime: 30_000,
  });
}

export function useLearnerSubmissionQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.learnerSubmissions.detail(id),
    queryFn: async () => getMockSubmissionDetail(id),
    staleTime: 30_000,
  });
}
