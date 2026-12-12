"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, publicApi } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type {
  CreateCourseRequest,
  UniversityCoursesQueryParams,
  UpdateCourseRequest,
} from "@/services/courses-api";
import type { ListQueryParams } from "@/services/types/common-types";

const DEFAULT_COURSES_PARAMS: ListQueryParams = {
  page: 1,
  pageSize: 50,
};

const DEFAULT_UNIVERSITY_COURSES_PARAMS: UniversityCoursesQueryParams = {
  page: 1,
  pageSize: 50,
};

export function useCourses(
  params: ListQueryParams = DEFAULT_COURSES_PARAMS,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.courses.list(params),
    queryFn: ({ signal }) => publicApi.courses.getAll(params, signal),
    select: (response) => response.data,
    placeholderData: (previous) => previous,
    enabled,
  });
}

export function useUniversityCourses(
  params: UniversityCoursesQueryParams = DEFAULT_UNIVERSITY_COURSES_PARAMS,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.learnerCourses.list(params),
    queryFn: ({ signal }) => api.learnerCourses.list(params, signal),
    select: (response) => response.data,
    placeholderData: (previous) => previous,
    enabled,
  });
}

export function useAdminCourseDetail(slug: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.courses.adminDetail(slug),
    queryFn: ({ signal }) => api.courses.getAdminBySlug(slug, signal),
    select: (response) => response.data,
    enabled: enabled && Boolean(slug),
  });
}

export function useCreateSkillOsCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCourseRequest) => api.courses.create(payload),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.courses.lists() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.lists() }),
      ]),
  });
}

export function useUpdateSkillOsCourse(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateCourseRequest) => api.courses.update(slug, payload),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.courses.detail(slug) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.courses.adminDetail(slug) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.courses.lists() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.detail(slug) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.lists() }),
      ]),
  });
}

export function useEnrolledCourses(enabled = true) {
  return useQuery({
    queryKey: ["learner", "enrolled-courses"] as const,
    queryFn: ({ signal }) => api.learnerCourses.enrolled(signal),
    select: (response) => response.data ?? [],
    enabled,
    staleTime: 60_000,
  });
}
