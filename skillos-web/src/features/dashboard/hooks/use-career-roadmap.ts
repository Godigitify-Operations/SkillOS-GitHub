"use client";

import { useQuery } from "@tanstack/react-query";
import { publicApi } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import { ApiError } from "@/services/errors";
import type { CareerRoadmapDto } from "@/services/career-roadmaps-api";

export function useCareerRoadmap(role?: string) {
  return useQuery<CareerRoadmapDto | null>({
    queryKey: queryKeys.careerRoadmaps.byRole(role),
    queryFn: async ({ signal }) => {
      try {
        const res = await publicApi.careerRoadmaps.getByRole(role, signal);
        return res.data ?? null;
      } catch (error) {
        if (error instanceof ApiError && error.isNotFound) {
          return null;
        }
        throw error;
      }
    },
    staleTime: 10 * 60_000,
    retry: false,
  });
}
