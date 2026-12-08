"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { StudentInviteItemDto } from "@/services/institute-students-api";
import type {
  CohortEnrollmentSource,
  CreateCohortPayload,
  UpdateCohortPayload,
} from "@/services/cohorts-api";

export function useCreateCohortMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCohortPayload) => api.cohorts.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
    },
  });
}

export function useUpdateCohortMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateCohortPayload) => api.cohorts.update(payload),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.detail(vars.id) });
    },
  });
}

export function useAddCohortMembersMutation(cohortId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ emails, enrollmentSource }: { emails: string[]; enrollmentSource?: CohortEnrollmentSource }) =>
      api.cohorts.addMembers(cohortId, emails, enrollmentSource),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.detail(cohortId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.members(cohortId) });
    },
  });
}

export function useWithdrawCohortMemberMutation(cohortId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ memberId, reason }: { memberId: string; reason?: string }) =>
      api.cohorts.withdrawMember(cohortId, memberId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.detail(cohortId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.members(cohortId) });
    },
  });
}

export function useTransferCohortMemberMutation(cohortId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ memberId, targetCohortId, reason }: { memberId: string; targetCohortId: string; reason?: string }) =>
      api.cohorts.transferMember(cohortId, memberId, targetCohortId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.detail(cohortId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.members(cohortId) });
    },
  });
}

export function useExportCohortMembersMutation(cohortId: string) {
  return useMutation({
    mutationFn: () => api.cohorts.exportMembers(cohortId),
  });
}

export function useInviteCohortStudentsMutation(cohortId: string, cohortName: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items: StudentInviteItemDto[]) =>
      api.instituteStudents.inviteStudents({
        cohortId,
        batchName: cohortName,
        students: items,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.detail(cohortId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.members(cohortId) });
    },
  });
}
