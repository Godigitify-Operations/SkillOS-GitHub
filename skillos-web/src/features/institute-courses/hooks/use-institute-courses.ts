"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type {
  CreateCourseAssignmentRequest,
  CreateCourseLabRequest,
  CreateCourseModuleRequest,
  CreateCourseResourceRequest,
  InstituteCoursesQueryParams,
  UpdateCourseAssignmentRequest,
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

/** Assignment mutations invalidate course detail and list counts. */
function invalidateAfterAssignmentWrite(queryClient: QueryClient, slug: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.detail(slug) }),
    queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.lists() }),
  ]);
}

export function useCreateCourseAssignment(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCourseAssignmentRequest) => api.instituteCourses.createAssignment(slug, payload),
    onSuccess: () => invalidateAfterAssignmentWrite(queryClient, slug),
  });
}

export function useUpdateCourseAssignment(slug: string, assignmentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateCourseAssignmentRequest) => api.instituteCourses.updateAssignment(slug, assignmentId, payload),
    onSuccess: () => invalidateAfterAssignmentWrite(queryClient, slug),
  });
}

export function useDeleteCourseAssignment(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (assignmentId: string) => api.instituteCourses.deleteAssignment(slug, assignmentId),
    onSuccess: () => invalidateAfterAssignmentWrite(queryClient, slug),
  });
}

export function useCreateCourseModule(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCourseModuleRequest) => api.instituteCourses.createModule(slug, payload),
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.detail(slug) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.lists() }),
      ]);
    },
  });
}

export function useUploadMedia() {
  return useMutation({
    mutationFn: (file: File) => api.instituteCourses.uploadMedia(file),
  });
}

function invalidateAfterResourceWrite(queryClient: QueryClient, slug: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.detail(slug) }),
    queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.lists() }),
  ]);
}

export function useCreateCourseResource(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCourseResourceRequest) => api.instituteCourses.createResource(slug, payload),
    onSuccess: () => invalidateAfterResourceWrite(queryClient, slug),
  });
}

export function useDeleteCourseResource(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (resourceId: string) => api.instituteCourses.deleteResource(slug, resourceId),
    onSuccess: () => invalidateAfterResourceWrite(queryClient, slug),
  });
}
