"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type {
  GetLearnerContestAnalyticsParams,
  ListLearnerContestsParams,
  ListLearnerLeaderboardParams,
} from "@/services/learner-contests-api";
import { toast } from "sonner";

export function useLearnerContestsQuery(params: ListLearnerContestsParams = {}) {
  return useQuery({
    queryKey: queryKeys.learnerContests.list(params),
    queryFn: async ({ signal }) => {
      const res = await api.learnerContests.list(params, signal);
      return res.data;
    },
    staleTime: 30_000,
    refetchInterval: 15_000,
  });
}

export function useLearnerContestDetailQuery(slug: string) {
  return useQuery({
    queryKey: queryKeys.learnerContests.detail(slug),
    queryFn: async ({ signal }) => {
      const res = await api.learnerContests.getBySlug(slug, signal);
      return res.data;
    },
    enabled: Boolean(slug),
    staleTime: 0,
    refetchOnMount: "always",
    refetchInterval: (query) =>
      query.state.data?.phase === "ended" ? false : 15_000,
  });
}

export function useLearnerLeaderboardQuery(
  params: ListLearnerLeaderboardParams = {},
) {
  return useQuery({
    queryKey: queryKeys.learnerContests.leaderboard(params),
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
    queryKey: queryKeys.learnerContests.analytics(params),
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
        queryKey: queryKeys.learnerContests.all(),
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
