"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, publicApi } from "@/api/client";
import { appChangePassword } from "@/services/app-auth-api";
import { queryKeys } from "@/lib/query/keys";
import type {
  ChangePasswordRequest,
  UpdateMyConnectedAccountsRequest,
  UpdateMyInstituteRequest,
  UpdateMyLanguageRequest,
  UpdateMyProfileRequest,
  UpdateNotificationPreferencesRequest,
} from "@/services/types/auth-types";

/**
 * The signed-in user's own record — `GET /api/auth/me`, which resolves the user from the
 * token and takes no id.
 *
 * The shell (topbar avatar, sidebar profile card) reads the name from `useSession()`, which already
 * has it from the permissions call; this adds the fields only the profile carries, such as the email.
 */
export function useMyProfile(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.me.profile(),
    queryFn: ({ signal }) => api.auth.myProfile(signal),
    select: (response) => response.data,
    staleTime: 5 * 60_000,
    enabled: options?.enabled ?? true,
  });
}

export function useUpdateMyProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateMyProfileRequest) => api.auth.updateProfile(payload),
    onSuccess: (response) => {
      queryClient.setQueryData(queryKeys.me.profile(), response);
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.profile() });
    },
  });
}

export function useUpdateMyInstituteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateMyInstituteRequest) => api.auth.updateInstitute(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.profile() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.instituteStudents.batches() });
    },
  });
}

export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: (payload: ChangePasswordRequest) => appChangePassword(payload),
  });
}

export function useMyNotificationPreferences(enabled = true) {
  return useQuery({
    queryKey: queryKeys.me.notifications(),
    queryFn: ({ signal }) => api.auth.myNotifications(signal),
    select: (res) => res.data,
    enabled,
  });
}

export function useUpdateNotificationPreferencesMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateNotificationPreferencesRequest) =>
      api.auth.updateNotifications(payload),
    onSuccess: (res) => {
      if (res.data) {
        qc.setQueryData(queryKeys.me.notifications(), res);
      }
      void qc.invalidateQueries({ queryKey: queryKeys.me.notifications() });
    },
  });
}

export function useUpdateMyLanguageMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateMyLanguageRequest) => api.auth.updateLanguage(payload),
    onSuccess: (res) => {
      if (res.data) {
        qc.setQueryData(queryKeys.me.profile(), res);
      }
      void qc.invalidateQueries({ queryKey: queryKeys.me.profile() });
    },
  });
}

export function useUpdateConnectedAccountsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateMyConnectedAccountsRequest) =>
      api.auth.updateConnectedAccounts(payload),
    onSuccess: (res) => {
      if (res.data) {
        qc.setQueryData(queryKeys.me.profile(), res);
      }
      void qc.invalidateQueries({ queryKey: queryKeys.me.profile() });
    },
  });
}

export function useUploadProfileImageMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => api.auth.uploadProfileImage(file),
    onSuccess: (res) => {
      if (res.data) {
        qc.setQueryData(queryKeys.me.profile(), res);
      }
      void qc.invalidateQueries({ queryKey: queryKeys.me.profile() });
    },
  });
}

export function useDeleteProfileImageMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.auth.deleteProfileImage(),
    onSuccess: (res) => {
      if (res.data) {
        qc.setQueryData(queryKeys.me.profile(), res);
      }
      void qc.invalidateQueries({ queryKey: queryKeys.me.profile() });
    },
  });
}

export function useLanguageOptions(enabled = true) {
  return useQuery({
    queryKey: queryKeys.me.languages(),
    queryFn: ({ signal }) => api.auth.languages(signal),
    select: (res) => res.data ?? [],
    enabled,
    staleTime: 10 * 60 * 1000,
  });
}

export function useStateOptions(enabled = true) {
  return useQuery({
    queryKey: queryKeys.institutions.states(),
    queryFn: ({ signal }) => publicApi.institutions.states(undefined, 200, signal),
    select: (res) => res.data?.states ?? [],
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCityOptions(state?: string, enabled = true) {
  const normalizedState = state?.trim() || undefined;
  return useQuery({
    queryKey: queryKeys.institutions.cities(normalizedState),
    queryFn: ({ signal }) => publicApi.institutions.cities(normalizedState, undefined, undefined, signal),
    select: (res) => res.data?.cities ?? [],
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}
