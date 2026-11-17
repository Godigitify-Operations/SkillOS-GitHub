"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import type { CompleteOnboardingPayload } from "../schemas/onboarding";
import {
  fetchCoursesForStage,
  fetchInstitutions,
  fetchOnboardingOptions,
  fetchTechRoles,
  getOnboardingProfile,
  saveOnboardingStep,
  type OnboardingOptionsData,
} from "@/services/app-onboarding-api";

export function useOnboardingOptions() {
  return useQuery<OnboardingOptionsData | null>({
    queryKey: queryKeys.catalog.options(),
    queryFn: () => fetchOnboardingOptions(),
    staleTime: 10 * 60_000,
  });
}

export function useCoursesForStage(stage?: string) {
  return useQuery<string[]>({
    queryKey: queryKeys.catalog.courses(stage),
    queryFn: () => (stage ? fetchCoursesForStage(stage) : Promise.resolve([])),
    enabled: !!stage,
    staleTime: 5 * 60_000,
  });
}

export function useInstitutions(query?: string) {
  return useQuery<string[]>({
    queryKey: queryKeys.catalog.institutions(query),
    queryFn: () => fetchInstitutions(query),
    staleTime: 5 * 60_000,
  });
}

export function useTechRoles() {
  return useQuery<string[]>({
    queryKey: queryKeys.catalog.techRoles(),
    queryFn: () => fetchTechRoles(),
    staleTime: 10 * 60_000,
  });
}

export function useOnboardingProfile() {
  return useQuery<CompleteOnboardingPayload | null>({
    queryKey: queryKeys.onboarding.profile(),
    queryFn: () => getOnboardingProfile(),
    staleTime: 60_000,
    retry: false,
  });
}

export function useSaveOnboardingStepMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (stepData: Partial<CompleteOnboardingPayload> & { isComplete?: boolean; educationStage?: string; learningLanguage?: string }) =>
      saveOnboardingStep(stepData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.onboarding.profile() });
    },
  });
}
