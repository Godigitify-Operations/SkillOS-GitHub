"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, publicApi } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { CompleteOnboardingPayload } from "../schemas/onboarding";
import { saveOnboardingStep } from "@/services/app-onboarding-api";

export function useOnboardingOptions() {
  return useQuery({
    queryKey: queryKeys.catalog.options(),
    queryFn: () => publicApi.catalog.getOnboardingOptions(),
    select: (res) => res.data,
    staleTime: 10 * 60_000,
  });
}

export function useCoursesForStage(stage?: string) {
  return useQuery({
    queryKey: queryKeys.catalog.courses(stage),
    queryFn: () => publicApi.catalog.getCourses(stage),
    select: (res) => res.data?.courses ?? [],
    enabled: !!stage,
    staleTime: 5 * 60_000,
  });
}

export function useOnboardingProfile() {
  return useQuery({
    queryKey: queryKeys.onboarding.profile(),
    queryFn: () => api.onboarding.getProfile(),
    select: (res) => res.data,
    staleTime: 60_000,
  });
}

export function useSaveOnboardingStepMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (stepData: Partial<CompleteOnboardingPayload> & { isComplete?: boolean }) =>
      saveOnboardingStep(stepData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.onboarding.profile() });
    },
  });
}
