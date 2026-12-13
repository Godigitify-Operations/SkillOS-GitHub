"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { browserTimeZone } from "@/lib/date-format";
import { queryKeys } from "@/lib/query/keys";

/** Institute totals and the newest institutes — `GET admin/institutes/summary`. */
export function useAdminInstitutesSummary() {
  return useQuery({
    queryKey: queryKeys.adminInstitutes.summary(),
    queryFn: ({ signal }) => api.adminInstitutes.getSummary(browserTimeZone(), signal),
    select: (res) => res.data,
    staleTime: 60_000,
  });
}
