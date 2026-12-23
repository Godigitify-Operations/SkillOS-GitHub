"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type {
  CreateCourseAssignmentRequest,
  CreateCourseLabRequest,
  CreateCourseLectureRequest,
  CreateCourseModuleRequest,
  CreateCourseResourceRequest,
  CreateInstituteCourseRequest,
  InstituteCoursesQueryParams,
  UpdateCourseAssignmentRequest,
  UpdateCourseLabRequest,
  UpdateCourseLectureRequest,
  UpdateCourseResourceRequest,
  UpdateInstituteCourseRequest,
} from "@/services/institute-courses-api";

export function useInstituteCoursesTable(
  params: InstituteCoursesQueryParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: queryKeys.instituteCourses.list(params),
    queryFn: ({ signal }) => api.instituteCourses.getTable(params, signal),
    select: (response) => response.data,
    placeholderData: (previous) => previous,
    enabled: options?.enabled ?? true,
  });
}

export function useInstituteDepartments(universityId?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.instituteCourses.departments(universityId),
    queryFn: ({ signal }) => api.instituteCourses.getDepartments(universityId, signal),
    select: (response) => response.data ?? [],
    staleTime: 5 * 60 * 1000,
    enabled: options?.enabled ?? true,
  });
}

export function useCourseMetadata() {
  return useQuery({
    queryKey: queryKeys.instituteCourses.meta(),
    queryFn: ({ signal }) => api.instituteCourses.getMetadata(signal),
    select: (response) => response.data,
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

export function useDeleteCourseLab(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (labId: string) => api.instituteCourses.deleteLab(slug, labId),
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

export type UploadMediaInput = File | { file: File; onProgress?: (percent: number) => void };

export function useUploadMedia() {
  return useMutation({
    mutationFn: (input: UploadMediaInput) =>
      input instanceof File
        ? api.instituteCourses.uploadMedia(input)
        : api.instituteCourses.uploadMedia(input.file, input.onProgress),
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

export function useUpdateCourseResource(slug: string, resourceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateCourseResourceRequest) =>
      api.instituteCourses.updateResource(slug, resourceId, payload),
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

export function useCreateCourseLecture(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCourseLectureRequest) => api.instituteCourses.createLecture(slug, payload),
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.detail(slug) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.lists() }),
      ]);
    },
  });
}

export function useUpdateCourseLecture(slug: string, lectureId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateCourseLectureRequest) => api.instituteCourses.updateLecture(slug, lectureId, payload),
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.detail(slug) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.lists() }),
      ]);
    },
  });
}

export function useCreateInstituteCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateInstituteCourseRequest) => api.instituteCourses.createCourse(payload),
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.lists() }),
      ]);
    },
  });
}

export function useUpdateInstituteCourse(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateInstituteCourseRequest) => api.instituteCourses.updateCourse(slug, payload),
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.detail(slug) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.lists() }),
      ]);
    },
  });
}

export function useDeleteInstituteCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (slug: string) => api.instituteCourses.deleteCourse(slug),
    onSuccess: (_data, slug) => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.lists() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.detail(slug) }),
      ]);
    },
  });
}

export function useDeleteCourseModule(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (moduleId: string) => api.instituteCourses.deleteModule(slug, moduleId),
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.detail(slug) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.lists() }),
      ]);
    },
  });
}

export function useDeleteCourseLecture(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (lectureId: string) => api.instituteCourses.deleteLecture(slug, lectureId),
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.detail(slug) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.instituteCourses.lists() }),
      ]);
    },
  });
}
