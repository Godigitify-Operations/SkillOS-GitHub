"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type {
  RunLabSamplePayload,
  SubmitAssignmentPayload,
  SubmitLabPayload,
} from "@/services/learner-submissions-api";

export interface UploadedSubmissionFile {
  blobKey: string;
  fileName: string;
  fileSizeBytes: number;
  contentType: string | null;
}

export async function uploadSubmissionFile(workItemId: string, file: File): Promise<UploadedSubmissionFile> {
  const res = await api.learnerSubmissions.uploadFile(workItemId, file);
  return {
    blobKey: res.data.blobKey,
    fileName: res.data.fileName,
    fileSizeBytes: res.data.fileSizeBytes,
    contentType: res.data.contentType || null,
  };
}

export function useLearnerSubmissionsQuery() {
  return useQuery({
    queryKey: queryKeys.learnerSubmissions.overview(),
    queryFn: async ({ signal }) => {
      const res = await api.learnerSubmissions.overview(signal);
      return res.data;
    },
    staleTime: 30_000,
  });
}

export function useLearnerSubmissionQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.learnerSubmissions.detail(id),
    queryFn: async ({ signal }) => {
      const res = await api.learnerSubmissions.detail(id, signal);
      return res.data;
    },
    staleTime: 30_000,
  });
}

export function useLearnerContestResultQuery(contestId: string) {
  return useQuery({
    queryKey: queryKeys.learnerSubmissions.contestResult(contestId),
    queryFn: async ({ signal }) => {
      const res = await api.learnerSubmissions.contestResult(contestId, signal);
      return res.data;
    },
    staleTime: 30_000,
  });
}

export function useSubmitAssignmentMutation(workItemId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      file: File | null;
      uploaded?: UploadedSubmissionFile | null;
      externalUrl: string;
      academicIntegrityDeclared: boolean;
    }) => {
      const uploaded = input.uploaded ?? (input.file ? await uploadSubmissionFile(workItemId, input.file) : null);

      const payload: SubmitAssignmentPayload = {
        blobKey: uploaded?.blobKey ?? null,
        fileName: uploaded?.fileName ?? null,
        fileSizeBytes: uploaded?.fileSizeBytes ?? null,
        contentType: uploaded?.contentType ?? null,
        externalUrl: input.externalUrl.trim() || null,
        academicIntegrityDeclared: input.academicIntegrityDeclared,
      };
      const res = await api.learnerSubmissions.submitAssignment(workItemId, payload);
      return res.data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.learnerSubmissions.detail(workItemId), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.learnerSubmissions.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.courseLearning.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.skillPassports.all() });
    },
  });
}

export function useSubmitLabMutation(workItemId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      language?: string | null;
      sourceCode?: string | null;
      file?: File | null;
      uploaded?: UploadedSubmissionFile | null;
      externalUrl?: string | null;
      academicIntegrityDeclared: boolean;
    }) => {
      const uploaded = input.uploaded ?? (input.file ? await uploadSubmissionFile(workItemId, input.file) : null);

      const payload: SubmitLabPayload = {
        language: input.language ?? null,
        sourceCode: input.sourceCode ?? null,
        blobKey: uploaded?.blobKey ?? null,
        fileName: uploaded?.fileName ?? null,
        fileSizeBytes: uploaded?.fileSizeBytes ?? null,
        contentType: uploaded?.contentType ?? null,
        externalUrl: input.externalUrl?.trim() || null,
        academicIntegrityDeclared: input.academicIntegrityDeclared,
      };
      const res = await api.learnerSubmissions.submitLab(workItemId, payload);
      return res.data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.learnerSubmissions.detail(workItemId), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.learnerSubmissions.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.courseLearning.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.skillPassports.all() });
    },
  });
}

export function useRunLabSampleMutation(workItemId: string) {
  return useMutation({
    mutationFn: async (payload: RunLabSamplePayload) => {
      const res = await api.learnerSubmissions.runLabSample(workItemId, payload);
      return res.data;
    },
  });
}

export function useDownloadAttempt(workItemId: string) {
  return useMutation({
    mutationFn: async (attemptId: string) => {
      const res = await api.learnerSubmissions.downloadAttempt(workItemId, attemptId);
      return res.data?.url ?? null;
    },
  });
}

export function useDownloadBriefFile(workItemId: string) {
  return useMutation({
    mutationFn: async (fileId: string) => {
      const res = await api.learnerSubmissions.downloadBriefFile(workItemId, fileId);
      return res.data?.url ?? null;
    },
  });
}
