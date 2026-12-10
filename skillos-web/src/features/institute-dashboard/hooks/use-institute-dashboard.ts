"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";

export function useInstituteDashboardQuery() {
  return useQuery({
    queryKey: queryKeys.instituteDashboard.overview(),
    queryFn: async ({ signal }) => {
      const res = await api.instituteDashboard.overview(signal);
      return res.data;
    },
    staleTime: 30_000,
  });
}
