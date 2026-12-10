"use client";

import { useQuery } from "@tanstack/react-query";
import { api, publicApi } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type {
  CohortDetailDto,
  CohortMemberStatus,
  GetCohortsParams,
  GetInstituteMentorsParams,
} from "@/services/cohorts-api";
import type { ApiOkResponse } from "@/services/types/api-types";

export function useCohorts(params?: GetCohortsParams, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.cohorts.list(params as Record<string, unknown>),
    queryFn: ({ signal }) => api.cohorts.list(params, signal),
    select: (res) => res.data,
    placeholderData: (prev) => prev,
    staleTime: 30 * 1000,
    enabled: options?.enabled ?? true,
  });
}

export function useCohortLookups() {
  return useQuery({
    queryKey: queryKeys.cohorts.lookups(),
    queryFn: ({ signal }) => api.cohorts.lookups(signal),
    select: (res) => res.data,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCohortDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.cohorts.detail(id),
    queryFn: ({ signal }) => api.cohorts.getById(id, signal),
    select: (res) => res.data,
    enabled: Boolean(id),
  });
}

export function usePublicCohortBySlug(slug: string, initialData?: CohortDetailDto | null) {
  const initialResponse: ApiOkResponse<CohortDetailDto> | undefined = initialData
    ? { statusCode: 200, message: "", data: initialData, timestamp: "" }
    : undefined;
  return useQuery<ApiOkResponse<CohortDetailDto>, Error, CohortDetailDto | undefined>({
    queryKey: queryKeys.cohorts.publicBySlug(slug),
    queryFn: ({ signal }) => publicApi.cohorts.getPublicBySlug(slug, signal),
    select: (res) => res.data,
    initialData: initialResponse,
    enabled: Boolean(slug),
    retry: false,
  });
}

export function useCohortMembers(cohortId: string, params?: { status?: CohortMemberStatus; search?: string }) {
  return useQuery({
    queryKey: queryKeys.cohorts.members(cohortId, params as Record<string, unknown>),
    queryFn: ({ signal }) => api.cohorts.getMembers(cohortId, params, signal),
    select: (res) => res.data,
    enabled: Boolean(cohortId),
  });
}

export function useCohortMentors(cohortId: string) {
  return useQuery({
    queryKey: queryKeys.cohorts.mentors(cohortId),
    queryFn: ({ signal }) => api.cohorts.getMentors(cohortId, signal),
    select: (res) => res.data,
    enabled: Boolean(cohortId),
  });
}

export function useInstituteMentors(params?: GetInstituteMentorsParams) {
  return useQuery({
    queryKey: queryKeys.cohorts.instituteMentors(params as Record<string, unknown>),
    queryFn: ({ signal }) => api.cohorts.getInstituteMentors(params, signal),
    select: (res) => res.data,
    placeholderData: (prev) => prev,
  });
}

export function useCheckLearnersByEmail(emails: string[]) {
  const normalized = emails.map((e) => e.trim().toLowerCase()).filter(Boolean);
  const key = normalized.join(",");
  return useQuery({
    queryKey: queryKeys.cohorts.checkLearners(key),
    queryFn: () => api.cohorts.checkLearners(normalized),
    select: (res) => res.data ?? [],
    enabled: normalized.length > 0,
    staleTime: 30 * 1000,
    retry: false,
  });
}
