"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type {
  CreateCourseLabRequest,
  InstituteCoursesQueryParams,
} from "@/services/institute-courses-api";

const DEFAULT_PARAMS: InstituteCoursesQueryParams = {
  page: 1,
  pageSize: 20,
};

export function useInstituteCoursesTable(
  params: InstituteCoursesQueryParams = DEFAULT_PARAMS,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.instituteCourses.list(params),
    queryFn: ({ signal }) => api.instituteCourses.getTable(params, signal),
    select: (response) => response.data,
    placeholderData: (previous) => previous,
    enabled,
  });
}

export function useCourseContentManagerDetail(slug: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.instituteCourses.detail(slug),
    queryFn: ({ signal }) => api.instituteCourses.getBySlug(slug, signal),
    select: (response) => response.data,
    placeholderData: (previous) => previous,
    enabled: Boolean(slug) && enabled,
  });
}

export function useCreateCourseLab(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCourseLabRequest) =>
      api.instituteCourses.createLab(slug, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.instituteCourses.detail(slug),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.instituteCourses.lists(),
      });
    },
  });
}

