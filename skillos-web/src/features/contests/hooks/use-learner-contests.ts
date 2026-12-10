"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import type {
  GetLearnerContestAnalyticsParams,
  ListLearnerContestsParams,
  ListLearnerLeaderboardParams,
} from "@/services/learner-contests-api";
import { toast } from "sonner";

export const LEARNER_CONTESTS_KEYS = {
  all: ["learner-contests"] as const,
  list: (params: ListLearnerContestsParams) =>
    ["learner-contests", "list", params] as const,
  leaderboard: (params: ListLearnerLeaderboardParams) =>
    ["learner-contests", "leaderboard", params] as const,
  analytics: (params: GetLearnerContestAnalyticsParams) =>
    ["learner-contests", "analytics", params] as const,
};

export function useLearnerContestsQuery(params: ListLearnerContestsParams = {}) {
  return useQuery({
    queryKey: LEARNER_CONTESTS_KEYS.list(params),
    queryFn: async ({ signal }) => {
      const res = await api.learnerContests.list(params, signal);
      return res.data;
    },
    staleTime: 30_000,
  });
}

export function useLearnerLeaderboardQuery(
  params: ListLearnerLeaderboardParams = {},
) {
  return useQuery({
    queryKey: LEARNER_CONTESTS_KEYS.leaderboard(params),
    queryFn: async ({ signal }) => {
      const res = await api.learnerContests.leaderboard(params, signal);
      return res.data;
    },
    staleTime: 30_000,
  });
}

export function useLearnerContestAnalyticsQuery(
  params: GetLearnerContestAnalyticsParams = {},
) {
  return useQuery({
    queryKey: LEARNER_CONTESTS_KEYS.analytics(params),
    queryFn: async ({ signal }) => {
      const res = await api.learnerContests.analytics(params, signal);
      return res.data;
    },
    staleTime: 30_000,
  });
}

export function useJoinContestMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      slug,
      contestId,
    }: {
      slug: string;
      contestId?: string;
      title?: string;
    }) => api.learnerContests.join(slug, contestId),
    onSuccess: (_data, variables) => {
      toast.success(
        variables.title
          ? `Enrolled in ${variables.title}`
          : "Enrolled in contest",
      );
      void queryClient.invalidateQueries({
        queryKey: LEARNER_CONTESTS_KEYS.all,
      });
    },
    onError: (error: unknown) => {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Unable to enroll in this contest right now.";
      toast.error(message);
    },
  });
}
