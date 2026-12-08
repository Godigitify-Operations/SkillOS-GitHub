"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { InviteAdminLearnersRequestDto } from "@/services/admin-learners-api";

export function useInviteAdminLearnersMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: InviteAdminLearnersRequestDto) =>
      api.adminLearners.inviteLearners(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.adminLearners.all(),
      });
    },
  });
}
