"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { browserTimeZone } from "@/lib/date-format";
import { queryKeys } from "@/lib/query/keys";
import type { GetAdminLearnersParams } from "@/services/admin-learners-api";

/** Platform-wide student totals and 12 months of registrations — `GET admin/learners/stats`. */
export function useAdminLearnerStats() {
  return useQuery({
    queryKey: queryKeys.adminLearners.stats(),
    queryFn: ({ signal }) => api.adminLearners.getStats(browserTimeZone(), signal),
    select: (res) => res.data,
    staleTime: 60_000,
  });
}

export function useAdminLearners(params?: GetAdminLearnersParams) {
  return useQuery({
    queryKey: queryKeys.adminLearners.list(params as Record<string, unknown>),
    queryFn: ({ signal }) => api.adminLearners.getLearners(params, signal),
    select: (res) => res.data,
    placeholderData: (prev) => prev,
    staleTime: 60 * 1000,
  });
}

export function useAdminLearnerBatches(universityId?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.adminLearners.batches(universityId),
    queryFn: ({ signal }) => api.adminLearners.getBatches(universityId, signal),
    select: (res) => res.data,
    staleTime: 5 * 60 * 1000,
    enabled: options?.enabled ?? true,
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

export function useResendAdminLearnerInviteMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.adminLearners.resendInvite(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.adminLearners.all() });
    },
  });
}

export function useRevokeAdminLearnerInviteMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.adminLearners.revokeInvite(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.adminLearners.all() });
    },
  });
}

export function useRemoveAdminLearnerMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.adminLearners.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.adminLearners.all() });
    },
  });
}

export function useUpdateAdminLearnerRollNumberMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, rollNumber }: { id: string; rollNumber: string | null }) =>
      api.adminLearners.updateRollNumber(id, rollNumber),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.adminLearners.all() });
    },
  });
}
