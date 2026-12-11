"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import type { CourseDetailsDto } from "@/services/courses-api";
import type { LearnerCourseResponse } from "@/services/learner-courses-api";
export const courseLearningKey = (slug: string) => ["learner-course", slug] as const;
export function useCourseLearningQuery(course: CourseDetailsDto, initial?: LearnerCourseResponse) {
  return useQuery({
    queryKey: courseLearningKey(course.slug),
    queryFn: async ({ signal }) => {
      const response = await api.learnerCourses.detail(course.slug, signal);
      if (!response.data) throw new Error("Course unavailable");
      return response.data;
    },
    initialData: initial,
    select: data => data.learning,
    staleTime: 30_000,
  });
}
