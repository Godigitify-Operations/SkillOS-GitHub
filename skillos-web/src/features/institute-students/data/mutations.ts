"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, publicApi } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type {
  ActivateStudentRequestDto,
  InviteStudentsRequestDto,
} from "@/services/institute-students-api";

export function useInviteStudentsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: InviteStudentsRequestDto) =>
      api.instituteStudents.inviteStudents(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.instituteStudents.all(),
      });
    },
  });
}

export function useActivateStudentMutation() {
  return useMutation({
    mutationFn: (payload: ActivateStudentRequestDto) =>
      publicApi.invitation.activate(payload),
  });
}
