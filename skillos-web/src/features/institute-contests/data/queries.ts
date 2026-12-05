"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { CreateInstituteContestPayload } from "@/services/institute-contests-api";
import { CONTEST_STATUS_META, PROBLEM_BANK_PRESETS } from "./mock-contests";
import type {
  ContestIntegrityAlert,
  ContestLeaderboardRow,
  ContestStatus,
  ContestSubmissionRow,
  InstituteContest,
} from "../types/contest";

export { CONTEST_STATUS_META, PROBLEM_BANK_PRESETS };

export function useInstituteContests(): InstituteContest[] {
  const { data } = useQuery({
    queryKey: queryKeys.instituteContests.list(),
    queryFn: ({ signal }) => api.instituteContests.list({}, signal),
    select: (res) => res.data ?? [],
    staleTime: 30_000,
  });
  return data ?? [];
}

export function useInstituteContestBySlug(slug: string): InstituteContest | undefined {
  const { data } = useQuery({
    queryKey: queryKeys.instituteContests.detail(slug),
    queryFn: ({ signal }) => api.instituteContests.getBySlug(slug, signal),
    select: (res) => res.data,
    enabled: Boolean(slug),
    staleTime: 30_000,
  });
  return data;
}

export function useCreateInstituteContestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateInstituteContestPayload) =>
      api.instituteContests.create(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.all() });
      if (res.data?.slug) {
        queryClient.setQueryData(queryKeys.instituteContests.detail(res.data.slug), res);
      }
    },
  });
}

export function useUpdateContestStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, status }: { slug: string; status: ContestStatus }) =>
      api.instituteContests.updateStatus(slug, status),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.all() });
      queryClient.setQueryData(queryKeys.instituteContests.detail(vars.slug), res);
    },
  });
}

export function useExtendContestDurationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, extraMinutes }: { slug: string; extraMinutes: number }) =>
      api.instituteContests.extendDuration(slug, extraMinutes),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.all() });
      queryClient.setQueryData(queryKeys.instituteContests.detail(vars.slug), res);
    },
  });
}

export function useDeleteInstituteContestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) => api.instituteContests.delete(slug),
    onSuccess: (_res, slug) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.all() });
      queryClient.removeQueries({ queryKey: queryKeys.instituteContests.detail(slug) });
    },
  });
}

/** Monitor runtime data remains empty until judging runner and proctoring event streams are wired. */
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
