"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type {
  CreateProgrammeRequest,
  ProgrammesQueryParams,
  UpdateProgrammeRequest,
} from "@/services/programmes-api";

export function useProgrammesTable(
  params: ProgrammesQueryParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: queryKeys.programmes.list(params),
    queryFn: ({ signal }) => api.programmes.getTable(params, signal),
    select: (response) => response.data,
    placeholderData: (previous) => previous,
    enabled: options?.enabled ?? true,
  });
}

export function useProgramme(
  id: number,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: queryKeys.programmes.detail(id),
    queryFn: ({ signal }) => api.programmes.getById(id, signal),
    select: (response) => response.data,
    enabled: (options?.enabled ?? true) && Number.isFinite(id) && id > 0,
  });
}

export function useProgrammeLookups(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.programmes.lookups(),
    queryFn: ({ signal }) => api.programmes.getLookups(signal),
    select: (response) => response.data,
    staleTime: 5 * 60 * 1000,
    enabled: options?.enabled ?? true,
  });
}

export function useCreateProgramme() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateProgrammeRequest) => api.programmes.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.programmes.lists() });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.departments() });
    },
  });
}

export function useUpdateProgramme() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateProgrammeRequest }) =>
      api.programmes.update(id, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.programmes.lists() });
      queryClient.invalidateQueries({ queryKey: queryKeys.programmes.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.departments() });
    },
  });
}

export function useDeleteProgramme() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.programmes.delete(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.programmes.lists() });
      queryClient.invalidateQueries({ queryKey: queryKeys.programmes.detail(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.departments() });
    },
  });
}
