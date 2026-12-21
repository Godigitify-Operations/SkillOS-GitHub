"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";

export function useSetCoursePublication(courseId: string, slug: string) {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (publish: boolean) => api.instituteCourses.setPublication(courseId, publish),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.instituteCourses.detail(slug) }),
        client.invalidateQueries({ queryKey: queryKeys.instituteCourses.lists() }),
        client.invalidateQueries({ queryKey: queryKeys.courseLearning.all() }),
      ]);
    },
  });
}

export function useCourseAnnouncements(mappingId: string) {
  return useQuery({
    queryKey: queryKeys.instituteCourses.announcements(mappingId),
    queryFn: async () => (await api.instituteCourses.announcements(mappingId)).data ?? [],
  });
}

export function useSaveCourseAnnouncement(mappingId: string) {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      id?: string;
      title: string;
      body: string;
      isPinned: boolean;
      isPublished: boolean;
    }) =>
      api.instituteCourses.saveAnnouncement({
        programmeCourseId: mappingId,
        ...input,
      }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.instituteCourses.announcements(mappingId) }),
        client.invalidateQueries({ queryKey: queryKeys.courseLearning.all() }),
      ]);
    },
  });
}

export function useDeleteCourseAnnouncement(mappingId: string) {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (announcementId: string) => api.instituteCourses.deleteAnnouncement(announcementId),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.instituteCourses.announcements(mappingId) }),
        client.invalidateQueries({ queryKey: queryKeys.courseLearning.all() }),
      ]);
    },
  });
}
