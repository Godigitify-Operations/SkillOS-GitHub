"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, publicApi } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import { SIGN_IN_PATH } from "@/lib/routes";
import { getErrorMessage, isApiError } from "@/services/errors";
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
    queryKey: queryKeys.learnerCourses.enrolled(),
    queryFn: ({ signal }) => api.learnerCourses.enrolled(signal),
    select: (response) => response.data ?? [],
    enabled,
    staleTime: 60_000,
  });
}

export function useLearningProgressSummary(enabled = true) {
  return useQuery({
    queryKey: ["learnerCourses", "learning-progress"] as const,
    queryFn: ({ signal }) => api.learnerCourses.learningProgress(signal),
    select: (response) => response.data,
    enabled,
    staleTime: 60_000,
  });
}

export function useEnrollCourse() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ slug }: { slug: string; title: string }) =>
      api.learnerCourses.enroll(slug),
    onSuccess: async (_data, { slug, title }) => {
      toast.success(`Enrolled in ${title}!`);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.courseLearning.detail(slug),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.learnerCourses.enrolled(),
        }),
      ]);
      router.refresh();
    },
    onError: (err, { slug }) => {
      if (isApiError(err) && err.isUnauthorized) {
        const nextUrl = `/courses/${encodeURIComponent(slug)}`;
        const sep = SIGN_IN_PATH.includes("?") ? "&" : "?";
        router.push(`${SIGN_IN_PATH}${sep}next=${encodeURIComponent(nextUrl)}`);
        return;
      }
      toast.error(getErrorMessage(err, "Could not enroll in this course."));
    },
  });
}
