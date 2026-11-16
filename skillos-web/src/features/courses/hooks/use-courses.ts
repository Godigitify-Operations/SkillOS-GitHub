"use client";

import { useQuery } from "@tanstack/react-query";
import { publicApi } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { UniversityCoursesQueryParams } from "@/services/courses-api";
import type { ListQueryParams } from "@/services/types/common-types";

const DEFAULT_COURSES_PARAMS: ListQueryParams = {
  page: 1,
  pageSize: 50,
};

const DEFAULT_UNIVERSITY_COURSES_PARAMS: UniversityCoursesQueryParams = {
  semester: 1,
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
    queryKey: queryKeys.courses.university(params),
    queryFn: ({ signal }) => publicApi.courses.getUniversityCourses(params, signal),
    select: (response) => response.data,
    placeholderData: (previous) => previous,
    enabled,
  });
}
