"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { GetAdminMentorsParams } from "@/services/admin-mentors-api";

export function useAdminMentors(params: GetAdminMentorsParams) {
  return useQuery({
    queryKey: queryKeys.adminMentors.list(params as Record<string, unknown>),
    queryFn: ({ signal }) => api.adminMentors.list(params, signal),
    select: (res) => res.data,
    staleTime: 30_000,
  });
}
