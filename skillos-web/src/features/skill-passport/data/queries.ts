"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { UpdatePassportSettingsRequest } from "@/services/types/skill-passport-types";

export function useMySkillPassport() {
  return useQuery({
    queryKey: queryKeys.skillPassports.me(),
    queryFn: ({ signal }) => api.skillPassports.getMine(signal),
    select: (response) => response.data,
    staleTime: 60_000,
    retry: false,
  });
}

export function useSkillSuggestions(
  q: string,
  category?: number,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.skillPassports.suggestions(
      q.trim().toLowerCase(),
      category !== undefined ? String(category) : undefined,
    ),
    queryFn: ({ signal }) =>
      api.skillPassports.searchSkillSuggestions({ q, category, limit: 15 }, signal),
    select: (response) => response.data ?? [],
    enabled,
    staleTime: 30_000,
  });
}

export function useSyncPassportSkillsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (skills: string[]) => api.skillPassports.syncSkills(skills),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.skillPassports.me() });
      queryClient.invalidateQueries({ queryKey: queryKeys.skillPassports.suggestionsAll() });
      queryClient.invalidateQueries({ queryKey: queryKeys.onboarding.profile() });
    },
  });
}

export function useRemovePassportSkillMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (skillId: string) => api.skillPassports.removeSkill(skillId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.skillPassports.me() });
      queryClient.invalidateQueries({ queryKey: queryKeys.skillPassports.suggestionsAll() });
      queryClient.invalidateQueries({ queryKey: queryKeys.onboarding.profile() });
    },
  });
}

export function useUpdatePassportSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdatePassportSettingsRequest) =>
      api.skillPassports.updateSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.skillPassports.me() });
    },
  });
}
