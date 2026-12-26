"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { InviteSkillOsMentorPayload } from "@/services/admin-mentors-api";

export function useInviteSkillOsMentorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: InviteSkillOsMentorPayload) => api.adminMentors.invite(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminMentors.all() });
    },
  });
}

export function useResendAdminMentorInviteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.adminMentors.resendInvite(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminMentors.all() });
    },
  });
}

export function useRemoveAdminMentorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.adminMentors.revokeOrRemove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminMentors.all() });
    },
  });
}
