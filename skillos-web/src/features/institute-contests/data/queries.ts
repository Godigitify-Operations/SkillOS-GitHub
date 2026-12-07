"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type {
  CreateInstituteContestPayload,
  ListInstituteContestsParams,
} from "@/services/institute-contests-api";
import { CONTEST_STATUS_META, PROBLEM_BANK_PRESETS } from "./mock-contests";
import type {
  ContestAnnouncement,
  ContestEnrolledStudent,
  ContestIntegrityAlert,
  ContestLeaderboardRow,
  ContestStatus,
  ContestSubmissionRow,
  InstituteContest,
  InstituteContestsSummary,
} from "../types/contest";

export { CONTEST_STATUS_META, PROBLEM_BANK_PRESETS };

const EMPTY_SUMMARY: InstituteContestsSummary = {
  totalAll: 0,
  liveCount: 0,
  upcomingCount: 0,
  draftCount: 0,
  endedCount: 0,
  liveParticipants: 0,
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

export function useInstituteContestBySlug(slug: string): {
  contest: InstituteContest | undefined;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
} {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.instituteContests.detail(slug),
    queryFn: ({ signal }) => api.instituteContests.getBySlug(slug, signal),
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

export function useContestMonitorData(slug: string): {
  contest: InstituteContest | undefined;
  leaderboardRows: ContestLeaderboardRow[];
  submissions: ContestSubmissionRow[];
  initialAlerts: ContestIntegrityAlert[];
  announcements: ContestAnnouncement[];
  enrolledStudents: ContestEnrolledStudent[];
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
} {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.instituteContests.monitor(slug),
    queryFn: ({ signal }) => api.instituteContests.getMonitor(slug, signal),
    select: (res) => res.data,
    enabled: Boolean(slug),
    staleTime: 10_000,
    refetchInterval: (query) =>
      query.state.data?.data?.contest?.status === "live" ? 15_000 : false,
  });

  return {
    contest: data?.contest,
    leaderboardRows: data?.leaderboardRows ?? [],
    submissions: data?.submissions ?? [],
    initialAlerts: data?.integrityAlerts ?? [],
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
    }: {
      slug: string;
      alertId: string;
      resolved?: boolean;
    }) => api.instituteContests.resolveIntegrityAlert(slug, alertId, resolved),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.monitor(vars.slug) });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.detail(vars.slug) });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.all() });
    },
  });
}

export function useCreateContestAnnouncementMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, message }: { slug: string; message: string }) =>
      api.instituteContests.sendAnnouncement(slug, message),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.monitor(vars.slug) });
    },
  });
}

export function useContestSubmissionSource(slug: string, submissionId?: string | null) {
  return useQuery({
    queryKey: queryKeys.instituteContests.submissionSource(slug, submissionId ?? ""),
    queryFn: ({ signal }) => api.instituteContests.getSubmissionSource(slug, submissionId!, signal),
    select: (res) => res.data?.sourceCode ?? "",
    enabled: Boolean(slug && submissionId),
    staleTime: 60_000,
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
    }: {
      slug: string;
      submissionId: string;
      verdict: "Accepted" | "Partial" | "Wrong Answer" | "Time Limit Exceeded";
      score: number;
      runtimeMs: number;
    }) =>
      api.instituteContests.evaluateSubmission(slug, submissionId, {
        verdict,
        score,
        runtimeMs,
      }),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.monitor(vars.slug) });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.detail(vars.slug) });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteContests.all() });
    },
  });
}
