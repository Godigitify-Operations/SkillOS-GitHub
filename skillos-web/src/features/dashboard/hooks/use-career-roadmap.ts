"use client";

import { useQuery } from "@tanstack/react-query";
import { publicApi } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { CareerRoadmapDto } from "@/services/career-roadmaps-api";

export function useCareerRoadmap(role?: string) {
  return useQuery<CareerRoadmapDto | null>({
    queryKey: queryKeys.careerRoadmaps.byRole(role),
    queryFn: async () => {
      try {
        const res = await publicApi.careerRoadmaps.getByRole(role);
        return res.data ?? null;
      } catch {
        return null;
      }
    },
    staleTime: 10 * 60_000,
    retry: false,
  });
}
