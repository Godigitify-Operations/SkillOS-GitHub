"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { StudentInviteItemDto } from "@/services/institute-students-api";
import type {
  CohortStatus,
  CreateCohortPayload,
  UpdateCohortPayload,
} from "@/services/cohorts-api";

export function useCreateCohortMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCohortPayload) => api.cohorts.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteStudents.all() });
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
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteStudents.all() });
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
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteStudents.all() });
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
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteStudents.all() });
    },
  });
}

export function useExportCohortMembersMutation(cohortId: string) {
  return useMutation({
    mutationFn: () => api.cohorts.exportMembers(cohortId),
  });
}

export function useInviteCohortStudentsMutation(defaultCohortId: string, defaultCohortName: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      items: StudentInviteItemDto[];
      cohortId?: string;
      cohortName?: string;
      semester?: number | null;
    }) =>
      api.instituteStudents.inviteStudents({
        cohortId: payload.cohortId ?? defaultCohortId,
        batchName: payload.cohortName ?? defaultCohortName,
        semester: payload.semester ?? null,
        students: payload.items,
      }),
    onSuccess: (_res, variables) => {
      const targetId = variables.cohortId ?? defaultCohortId;
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.detail(targetId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.members(targetId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteStudents.all() });
    },
  });
}

export function useInviteCohortMentorsMutation(cohortId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { emails: string[]; semester?: number | null }) =>
      api.cohorts.inviteMentors(cohortId, payload.emails, payload.semester),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.detail(cohortId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.mentors(cohortId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.instituteMentors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteStudents.all() });
    },
  });
}

export function useRemoveCohortMentorMutation(cohortId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (mentorId: string) => api.cohorts.removeMentor(cohortId, mentorId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.detail(cohortId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.mentors(cohortId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.instituteMentors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteStudents.all() });
    },
  });
}

export function useUpdateCohortStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: CohortStatus }) =>
      api.cohorts.updateStatus(id, status),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteStudents.all() });
    },
  });
}

export function useDeleteCohort() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.cohorts.remove(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.detail(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.instituteMentors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteStudents.all() });
    },
  });
}
