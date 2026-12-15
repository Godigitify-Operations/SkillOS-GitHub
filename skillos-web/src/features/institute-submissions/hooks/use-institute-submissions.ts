"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type {
  GetInstituteSubmissionFiltersParams,
  GetInstituteSubmissionsParams,
  GetInstituteSubmissionsSummaryParams,
  GetNextInstituteSubmissionParams,
  GradeSubmissionPayload,
  InstituteSubmissionDetailDto,
} from "@/services/types/institute-submissions";

export function useInstituteSubmissionsListQuery(params: GetInstituteSubmissionsParams) {
  return useQuery({
    queryKey: queryKeys.instituteSubmissions.list(params),
    queryFn: async ({ signal }) => {
      const res = await api.instituteSubmissions.list(params, signal);
      return res.data;
    },
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

export function useInstituteSubmissionsSummaryQuery(params: GetInstituteSubmissionsSummaryParams) {
  return useQuery({
    queryKey: queryKeys.instituteSubmissions.summary(params),
    queryFn: async ({ signal }) => {
      const res = await api.instituteSubmissions.summary(params, signal);
      return res.data;
    },
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

export function useInstituteSubmissionFiltersQuery(params: GetInstituteSubmissionFiltersParams) {
  return useQuery({
    queryKey: queryKeys.instituteSubmissions.filters(params.kind, {
      search: params.search,
      cohortId: params.cohortId,
      page: params.page,
      pageSize: params.pageSize,
    }),
    queryFn: async ({ signal }) => {
      const res = await api.instituteSubmissions.filters(params, signal);
      return res.data;
    },
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useInstituteSubmissionDetailQuery(submissionId: string) {
  return useQuery({
    queryKey: queryKeys.instituteSubmissions.detail(submissionId),
    queryFn: async ({ signal }) => {
      const res = await api.instituteSubmissions.detail(submissionId, signal);
      return res.data;
    },
    staleTime: 15_000,
  });
}

function useSubmissionReviewMutationSuccess(submissionId: string) {
  const queryClient = useQueryClient();

  return (updated: InstituteSubmissionDetailDto) => {
    queryClient.setQueryData(queryKeys.instituteSubmissions.detail(submissionId), updated);
    void queryClient.invalidateQueries({ queryKey: queryKeys.instituteSubmissions.lists() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.instituteSubmissions.summaries() });
    void queryClient.invalidateQueries({ queryKey: [...queryKeys.instituteSubmissions.all(), "next"] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.learnerSubmissions.all() });
  };
}

export function useGradeSubmissionMutation(submissionId: string) {
  const onSuccess = useSubmissionReviewMutationSuccess(submissionId);

  return useMutation({
    mutationFn: async (payload: GradeSubmissionPayload) => {
      const res = await api.instituteSubmissions.grade(submissionId, payload);
      return res.data;
    },
    onSuccess,
  });
}

export async function fetchNextInstituteSubmission(
  params?: GetNextInstituteSubmissionParams,
  signal?: AbortSignal,
) {
  const res = await api.instituteSubmissions.next(params, signal);
  return res.data.submissionId;
}

export function useDownloadInstituteAttemptMutation(submissionId: string) {
  return useMutation({
    mutationFn: async (attemptId: string) => {
      const res = await api.instituteSubmissions.downloadAttempt(submissionId, attemptId);
      return res.data;
    },
  });
}

export function useDownloadInstituteBriefFileMutation(submissionId: string) {
  return useMutation({
    mutationFn: async (fileId: string) => {
      const res = await api.instituteSubmissions.downloadBriefFile(submissionId, fileId);
      return res.data;
    },
  });
}
