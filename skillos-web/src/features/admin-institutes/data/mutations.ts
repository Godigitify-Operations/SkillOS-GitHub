"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type {
  CreateAdminInstitutePayload,
  InstituteDetailsPayload,
  InviteInstituteAdminPayload,
} from "@/services/admin-institutes-api";

/**
 * Every write here can change the list, the tiles, the dashboard's summary card and a detail page at
 * once, so each one invalidates the whole `admin-institutes` key rather than guessing which.
 */
function useInvalidateInstitutes() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.adminInstitutes.all() });
}

export function useCreateAdminInstitute() {
  const invalidate = useInvalidateInstitutes();
  return useMutation({
    mutationFn: (payload: CreateAdminInstitutePayload) => api.adminInstitutes.create(payload),
    onSuccess: invalidate,
  });
}

export function useUpdateAdminInstitute(id: string) {
  const invalidate = useInvalidateInstitutes();
  return useMutation({
    mutationFn: (payload: InstituteDetailsPayload) => api.adminInstitutes.update(id, payload),
    onSuccess: invalidate,
  });
}

export function useInviteInstituteAdmin(id: string) {
  const invalidate = useInvalidateInstitutes();
  return useMutation({
    mutationFn: (payload: InviteInstituteAdminPayload) => api.adminInstitutes.invite(id, payload),
    onSuccess: invalidate,
  });
}

export function useResendInstituteAdminInvitation(id: string) {
  const invalidate = useInvalidateInstitutes();
  return useMutation({
    mutationFn: (invitationId: string) => api.adminInstitutes.resendInvitation(id, invitationId),
    onSuccess: invalidate,
  });
}

export function useRevokeInstituteAdminInvitation(id: string) {
  const invalidate = useInvalidateInstitutes();
  return useMutation({
    mutationFn: (invitationId: string) => api.adminInstitutes.revokeInvitation(id, invitationId),
    onSuccess: invalidate,
  });
}

/** Uploads a logo and resolves to its public URL — the `upload` that `ImageUploadInput` takes. */
export async function uploadInstituteLogo(file: File): Promise<string> {
  const res = await api.adminInstitutes.uploadLogo(file);
  return res.data?.url ?? "";
}
