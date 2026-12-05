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
    queryKey: queryKeys.onboarding.options(),
    queryFn: () => fetchOnboardingOptions(),
    staleTime: 10 * 60_000,
  });
}

export function useCoursesForStage(stage?: string) {
  return useQuery<string[]>({
    queryKey: queryKeys.courses.byStage(stage),
    queryFn: () => (stage ? fetchCoursesForStage(stage) : Promise.resolve([])),
    enabled: !!stage,
    staleTime: 5 * 60_000,
  });
}

export function useInstitutions(query?: string) {
  return useQuery<string[]>({
    queryKey: queryKeys.institutions.search(query),
    queryFn: () => fetchInstitutions(query),
    enabled: Boolean(query && query.trim().length >= 2),
    staleTime: 5 * 60_000,
  });
}

export function useTechRoles() {
  return useQuery<string[]>({
    queryKey: queryKeys.techRoles.all(),
    queryFn: () => fetchTechRoles(),
    staleTime: 10 * 60_000,
  });
}

export function useOnboardingProfile(options?: { enabled?: boolean }) {
  return useQuery<CompleteOnboardingPayload | null>({
    queryKey: queryKeys.onboarding.profile(),
    queryFn: () => getOnboardingProfile(),
    staleTime: 60_000,
    retry: false,
    enabled: options?.enabled ?? true,
  });
}

/**
 * Authoritative student experience check:
 * Only learners linked to a university via invite/enrollment (universityId set) receive the
 * University Student UI. Self-selected institutions during onboarding remain on the Working
 * Professional experience.
 */
export function isUniversityStudentProfile(
  profile?: Pick<CompleteOnboardingPayload, "universityId"> | null,
): boolean {
  return Boolean(profile?.universityId);
}

export function useSaveOnboardingStepMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (stepData: Partial<CompleteOnboardingPayload> & { isComplete?: boolean; educationStage?: string; learningLanguage?: string }) =>
      saveOnboardingStep(stepData),
    onSuccess: async (res, variables) => {
      queryClient.setQueryData<CompleteOnboardingPayload | null>(
        queryKeys.onboarding.profile(),
        (prev) => (prev ? { ...prev, ...variables, isComplete: Boolean(res.isComplete ?? prev.isComplete) } : prev),
      );
      await queryClient.invalidateQueries({ queryKey: queryKeys.onboarding.profile() });
    },
  });
}
