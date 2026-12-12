"use client";

import { useQuery } from "@tanstack/react-query";
import { api, publicApi } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { UniversityCoursesQueryParams } from "@/services/courses-api";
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
