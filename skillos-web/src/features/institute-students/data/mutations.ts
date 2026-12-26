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

export function useUpdateInstituteStudentRollNumber() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, rollNumber }: { id: string; rollNumber: string | null }) =>
      api.instituteStudents.updateRollNumber(id, rollNumber),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteStudents.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
    },
  });
}

export function useResendInstituteStudentInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.instituteStudents.resendInvite(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteStudents.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
    },
  });
}

export function useRevokeInstituteStudentInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.instituteStudents.revokeInvite(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteStudents.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
    },
  });
}

export function useRemoveInstituteStudent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.instituteStudents.removeStudent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteStudents.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
    },
  });
}

export function useMoveInstituteStudentBatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, targetCohortId }: { id: string; targetCohortId: string }) =>
      api.instituteStudents.moveBatch(id, targetCohortId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteStudents.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
    },
  });
}
