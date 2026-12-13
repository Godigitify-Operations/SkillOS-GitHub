"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { browserTimeZone } from "@/lib/date-format";
import { queryKeys } from "@/lib/query/keys";
import type { GetAdminInstitutesParams } from "@/services/admin-institutes-api";

/** Institute totals and the newest institutes — `GET admin/institutes/summary`. */
export function useAdminInstitutesSummary() {
  return useQuery({
    queryKey: queryKeys.adminInstitutes.summary(),
    queryFn: ({ signal }) => api.adminInstitutes.getSummary(browserTimeZone(), signal),
    select: (res) => res.data,
    staleTime: 60_000,
  });
}

/** The Institutes list, one page at a time; the previous page stays on screen while the next loads. */
export function useAdminInstitutes(params: GetAdminInstitutesParams) {
  return useQuery({
    queryKey: queryKeys.adminInstitutes.list(params as Record<string, unknown>),
    queryFn: ({ signal }) => api.adminInstitutes.list(params, signal),
    select: (res) => res.data,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

/** The tiles above the list — `GET admin/institutes/stats`. */
export function useAdminInstitutesStats() {
  return useQuery({
    queryKey: queryKeys.adminInstitutes.stats(),
    queryFn: ({ signal }) => api.adminInstitutes.getStats(signal),
    select: (res) => res.data,
    staleTime: 30_000,
  });
}

/** One institute with its admins and outstanding invitations. */
export function useAdminInstitute(id: string) {
  return useQuery({
    queryKey: queryKeys.adminInstitutes.detail(id),
    queryFn: ({ signal }) => api.adminInstitutes.getById(id, signal),
    select: (res) => res.data,
    enabled: Boolean(id),
  });
}
