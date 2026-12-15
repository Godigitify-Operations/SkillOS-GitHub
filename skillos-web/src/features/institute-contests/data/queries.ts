"use client";

import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type {
  CreateInstituteContestPayload,
  ListInstituteContestsParams,
  UpdateInstituteContestPayload,
} from "@/services/institute-contests-api";
import { CONTEST_STATUS_META } from "./mock-contests";
import type {
  ContestAnnouncement,
  ContestCancelledParticipant,
  ContestEnrolledStudent,
  ContestEvaluatedVerdict,
  ContestIntegrityAlert,
  ContestLeaderboardRow,
  ContestProblemConfig,
  ContestStatus,
  ContestSubmissionRow,
  InstituteContest,
  InstituteContestsSummary,
} from "../types/contest";

export { CONTEST_STATUS_META };

const EMPTY_SUMMARY: InstituteContestsSummary = {
  totalAll: 0,
  liveCount: 0,
  upcomingCount: 0,
  draftCount: 0,
  endedCount: 0,
  liveParticipants: 0,
  totalEnrolled: 0,
  avgIntegrity: 100,
  nextUpcomingTitle: null,
  cohortOptions: [],
};

export function useInstituteContests(params: ListInstituteContestsParams = {}): {
  contests: InstituteContest[];
  totalCount: number;
  page: number;
  pageSize: number;
  summary: InstituteContestsSummary;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
} {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.instituteContests.list(params as Record<string, unknown>),
    queryFn: ({ signal }) => api.instituteContests.list(params, signal),
    select: (res) => res.data,
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  });
  return {
    contests: data?.items ?? [],
    totalCount: data?.totalCount ?? 0,
    page: data?.page ?? (params.page ?? 1),
    pageSize: data?.pageSize ?? (params.pageSize ?? 100),
    summary: data?.summary ?? EMPTY_SUMMARY,
    isLoading,
    isError,
    error,
    refetch,
  };
}

export function useContestInstitutions(enabled = true) {
  return useQuery({
    queryKey: queryKeys.instituteContests.institutions(),
    queryFn: ({ signal }) => api.instituteContests.listInstitutions(signal),
    select: (res) => res.data ?? { institutions: [], globalLearnerCount: 0 },
    enabled,
    staleTime: 60_000,
  });
}

export function useContestProblemBank(universityId?: string | null) {
  return useQuery({
    queryKey: queryKeys.instituteContests.problemBank(universityId),
    queryFn: ({ signal }) => api.instituteContests.listProblemBank(universityId, signal),
    select: (res): ContestProblemConfig[] =>
      (res.data ?? []).map((item) => ({
        ...item,
        solvedCount: 0,
        attemptsCount: 0,
      })),
    staleTime: 60_000,
  });
}

export function useInstituteContestBySlug(slug: string, contestId?: string): {
  contest: InstituteContest | undefined;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
} {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.instituteContests.detail(slug, contestId),
    queryFn: ({ signal }) => api.instituteContests.getBySlug(slug, contestId, signal),
    select: (res) => res.data,
    enabled: Boolean(slug),
    staleTime: 30_000,
  });
  return { contest: data, isLoading, isError, error, refetch };
}

export function useCreateInstituteContestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateInstituteContestPayload) =>
      api.instituteContests.create(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.all() });
      if (res.data?.slug) {
        queryClient.setQueryData(queryKeys.instituteContests.detail(res.data.slug, res.data.id), res);
      }
    },
  });
}

export function useUpdateInstituteContestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      slug,
      payload,
      contestId,
    }: {
      slug: string;
      payload: UpdateInstituteContestPayload;
      contestId?: string;
    }) => api.instituteContests.update(slug, payload, contestId),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.all() });
      queryClient.setQueryData(queryKeys.instituteContests.detail(vars.slug, vars.contestId), res);
    },
  });
}

export function useUpdateContestStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, status, contestId }: { slug: string; status: ContestStatus; contestId?: string }) =>
      api.instituteContests.updateStatus(slug, status, contestId),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.all() });
      queryClient.setQueryData(queryKeys.instituteContests.detail(vars.slug, vars.contestId), res);
    },
  });
}

export function useExtendContestDurationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, extraMinutes, contestId }: { slug: string; extraMinutes: number; contestId?: string }) =>
      api.instituteContests.extendDuration(slug, extraMinutes, contestId),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.all() });
      queryClient.setQueryData(queryKeys.instituteContests.detail(vars.slug, vars.contestId), res);
    },
  });
}

export function useDeleteInstituteContestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, contestId }: { slug: string; contestId?: string }) =>
      api.instituteContests.delete(slug, contestId),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.all() });
      queryClient.removeQueries({ queryKey: queryKeys.instituteContests.detail(vars.slug, vars.contestId) });
    },
  });
}

export function useContestMonitorData(slug: string, contestId?: string): {
  contest: InstituteContest | undefined;
  leaderboardRows: ContestLeaderboardRow[];
  submissions: ContestSubmissionRow[];
  initialAlerts: ContestIntegrityAlert[];
  cancelledParticipants: ContestCancelledParticipant[];
  announcements: ContestAnnouncement[];
  enrolledStudents: ContestEnrolledStudent[];
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
} {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.instituteContests.monitor(slug, contestId),
    queryFn: ({ signal }) => api.instituteContests.getMonitor(slug, contestId, signal),
    select: (res) => res.data,
    enabled: Boolean(slug),
    staleTime: 10_000,
    refetchInterval: (query) => {
      const status = query.state.data?.data?.contest?.status;
      return status === "ended" || status === "draft" ? false : 15_000;
    },
  });

  return {
    contest: data?.contest,
    leaderboardRows: data?.leaderboardRows ?? [],
    submissions: data?.submissions ?? [],
    initialAlerts: data?.integrityAlerts ?? [],
    cancelledParticipants: data?.cancelledParticipants ?? [],
    announcements: data?.announcements ?? [],
    enrolledStudents: data?.enrolledStudents ?? [],
    isLoading,
    isError,
    error,
    refetch,
  };
}

export function useResolveContestIntegrityAlertMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      slug,
      alertId,
      resolved,
      contestId,
      approved,
    }: {
      slug: string;
      alertId: string;
      resolved?: boolean;
      contestId?: string;
      approved?: boolean;
    }) => api.instituteContests.resolveIntegrityAlert(slug, alertId, resolved, contestId, approved),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.monitor(vars.slug, vars.contestId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.detail(vars.slug, vars.contestId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.all() });
    },
  });
}

export function useCreateContestAnnouncementMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, message, contestId }: { slug: string; message: string; contestId?: string }) =>
      api.instituteContests.sendAnnouncement(slug, message, contestId),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.monitor(vars.slug, vars.contestId) });
    },
  });
}

export function useContestSubmissionSource(slug: string, submissionId?: string | null, contestId?: string) {
  return useQuery({
    queryKey: queryKeys.instituteContests.submissionSource(slug, submissionId ?? "", contestId),
    queryFn: ({ signal }) => api.instituteContests.getSubmissionSource(slug, submissionId!, contestId, signal),
    select: (res) => res.data?.sourceCode ?? "",
    enabled: Boolean(slug && submissionId),
    staleTime: 60_000,
  });
}

export function useContestSubmissionSources(slug: string, submissionIds: string[], contestId?: string) {
  return useQueries({
    queries: submissionIds.map((submissionId) => ({
      queryKey: queryKeys.instituteContests.submissionSource(slug, submissionId, contestId),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        api.instituteContests.getSubmissionSource(slug, submissionId, contestId, signal),
      select: (res: Awaited<ReturnType<typeof api.instituteContests.getSubmissionSource>>) =>
        res.data?.sourceCode ?? "",
      enabled: Boolean(slug && submissionId),
      staleTime: 60_000,
    })),
  });
}

export function useEvaluateContestSubmissionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      slug,
      submissionId,
      verdict,
      score,
      runtimeMs,
      contestId,
    }: {
      slug: string;
      submissionId: string;
      verdict: ContestEvaluatedVerdict;
      score: number;
      runtimeMs: number;
      contestId?: string;
    }) =>
      api.instituteContests.evaluateSubmission(
        slug,
        submissionId,
        {
          verdict,
          score,
          runtimeMs,
        },
        contestId,
      ),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.monitor(vars.slug, vars.contestId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.detail(vars.slug, vars.contestId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.all() });
    },
  });
}
