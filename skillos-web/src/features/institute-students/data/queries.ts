"use client";

import { useQuery } from "@tanstack/react-query";
import { api, publicApi } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { GetInstituteStudentsParams } from "@/services/institute-students-api";

export function useInstituteStudents(params?: GetInstituteStudentsParams) {
  return useQuery({
    queryKey: queryKeys.instituteStudents.list(params as Record<string, unknown>),
    queryFn: ({ signal }) => api.instituteStudents.getStudents(params, signal),
    select: (res) => res.data,
    placeholderData: (prev) => prev,
    staleTime: 30 * 1000,
  });
}

export function useInstituteBatches(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.instituteStudents.batches(),
    queryFn: ({ signal }) => api.instituteStudents.getBatches(signal),
    select: (res) => res.data,
    staleTime: 5 * 60 * 1000,
    enabled: options?.enabled ?? true,
  });
}

export function useValidateInvitation(token: string) {
  return useQuery({
    queryKey: queryKeys.invitation.validate(token),
    queryFn: ({ signal }) => publicApi.invitation.validate(token, signal),
    select: (res) => res.data,
    enabled: Boolean(token),
    retry: false,
  });
}
