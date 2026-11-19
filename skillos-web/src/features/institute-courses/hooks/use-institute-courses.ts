"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type {
  CreateCourseLabRequest,
  InstituteCoursesQueryParams,
  UpdateCourseLabRequest,
} from "@/services/institute-courses-api";

export function useInstituteCoursesTable(params: InstituteCoursesQueryParams) {
  return useQuery({
    queryKey: queryKeys.instituteCourses.list(params),
    queryFn: ({ signal }) => api.instituteCourses.getTable(params, signal),
    select: (response) => response.data,
    placeholderData: (previous) => previous,
  });
}

export function useInstituteDepartments() {
  return useQuery({
    queryKey: queryKeys.instituteCourses.departments(),
    queryFn: ({ signal }) => api.instituteCourses.getDepartments(signal),
    select: (response) => response.data ?? [],
    staleTime: 5 * 60 * 1000,
  });
}

export function useCourseContentManagerDetail(slug: string) {
  return useQuery({
    queryKey: queryKeys.instituteCourses.detail(slug),
    queryFn: ({ signal }) => api.instituteCourses.getBySlug(slug, signal),
    select: (response) => response.data,
    enabled: Boolean(slug),
  });
}

/** Both lab writers change the course's detail and the table's lab counts. */
function invalidateAfterLabWrite(queryClient: QueryClient, slug: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.detail(slug) }),
    queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.lists() }),
  ]);
}

export function useCreateCourseLab(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCourseLabRequest) => api.instituteCourses.createLab(slug, payload),
    onSuccess: () => invalidateAfterLabWrite(queryClient, slug),
  });
}

export function useUpdateCourseLab(slug: string, labId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateCourseLabRequest) => api.instituteCourses.updateLab(slug, labId, payload),
    onSuccess: () => invalidateAfterLabWrite(queryClient, slug),
  });
}
