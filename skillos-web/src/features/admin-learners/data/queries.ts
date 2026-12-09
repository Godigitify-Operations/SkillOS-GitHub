"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { GetAdminLearnersParams } from "@/services/admin-learners-api";

export function useAdminLearners(params?: GetAdminLearnersParams) {
  return useQuery({
    queryKey: queryKeys.adminLearners.list(params as Record<string, unknown>),
    queryFn: ({ signal }) => api.adminLearners.getLearners(params, signal),
    select: (res) => res.data,
    placeholderData: (prev) => prev,
    staleTime: 60 * 1000,
  });
}

export function useAdminLearnerBatches(universityId?: string) {
  return useQuery({
    queryKey: queryKeys.adminLearners.batches(universityId),
    queryFn: ({ signal }) => api.adminLearners.getBatches(universityId, signal),
    select: (res) => res.data,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * SuperAdmin counterpart of `useCheckLearnersByEmail`: the console has no tenant, so the check is
 * scoped by the university picked in the onboarding wizard. Disabled until both are known.
 */
export function useCheckAdminLearnersByEmail(universityId: string | undefined, emails: string[]) {
  const normalized = emails.map((e) => e.trim().toLowerCase()).filter(Boolean);
  const key = normalized.join(",");
  return useQuery({
    queryKey: queryKeys.adminLearners.checkLearners(universityId ?? "", key),
    queryFn: () => api.adminLearners.checkLearners(universityId!, normalized),
    select: (res) => res.data ?? [],
    enabled: Boolean(universityId) && normalized.length > 0,
    staleTime: 30 * 1000,
    retry: false,
  });
}
