"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { CourseDetailsDto } from "@/services/courses-api";
import type { LearnerCourseResponse } from "@/services/learner-courses-api";

export function useCourseLearningQuery(course: CourseDetailsDto, initial?: LearnerCourseResponse) {
  return useQuery({
    queryKey: queryKeys.courseLearning.detail(course.slug),
    queryFn: async ({ signal }) => {
      const response = await api.learnerCourses.detail(course.slug, signal);
      if (!response.data) throw new Error("Course unavailable");
      return response.data;
    },
    initialData: initial,
    select: (data) => data.learning,
    staleTime: 30_000,
  });
}

export function useLecturePlayback(lessonId: string) {
  return useQuery({
    queryKey: queryKeys.courseLearning.playback(lessonId),
    queryFn: async () => {
      const result = await api.learnerCourses.playback(lessonId);
      if (!result.data) throw new Error("Video unavailable");
      return result.data;
    },
    // Cache below the 15-min SAS TTL so reopening/re-rendering reuses the same URL & browser media cache
    staleTime: 5 * 60_000,
    gcTime: 10 * 60_000,
    retry: false,
  });
}

export function useSaveLectureProgress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      lessonId,
      positionSeconds,
      completed,
    }: {
      lessonId: string;
      positionSeconds: number;
      completed: boolean;
    }) => api.learnerCourses.progress(lessonId, positionSeconds, completed),
    onSuccess: (_data, variables) => {
      if (variables.completed) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.skillPassports.all() });
      }
    },
  });
}

export function useResourceDownload() {
  return useMutation({
    mutationFn: async (resourceId: string) => {
      const result = await api.learnerCourses.download(resourceId);
      if (!result.data) throw new Error("Resource unavailable");
      const url = new URL(result.data.url);
      if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("Invalid resource link");
      }
      return url.href;
    },
  });
}
