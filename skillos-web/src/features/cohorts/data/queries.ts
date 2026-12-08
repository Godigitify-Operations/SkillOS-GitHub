"use client";

import { useQuery } from "@tanstack/react-query";
import { api, publicApi } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { CohortMemberStatus, GetCohortsParams } from "@/services/cohorts-api";

export function useCohorts(params?: GetCohortsParams) {
  return useQuery({
    queryKey: queryKeys.cohorts.list(params as Record<string, unknown>),
    queryFn: ({ signal }) => api.cohorts.list(params, signal),
    select: (res) => res.data,
    staleTime: 30 * 1000,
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

export function usePublicCohortBySlug(slug: string) {
  return useQuery({
    queryKey: queryKeys.cohorts.publicBySlug(slug),
    queryFn: ({ signal }) => publicApi.cohorts.getPublicBySlug(slug, signal),
    select: (res) => res.data,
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
