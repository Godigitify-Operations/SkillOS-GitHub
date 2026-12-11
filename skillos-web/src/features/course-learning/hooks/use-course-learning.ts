"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import type { CourseDetailsDto } from "@/services/courses-api";
import { getMockCourseLearning } from "../data/mock-course-learning";

/**
 * The learner's progress and course work for one institute course.
 *
 * MOCK: resolves from `data/mock-course-learning.ts`. When the learner endpoints land, swap the
 * `queryFn` for the `api.*` call — the key and the `CourseLearning` shape stay.
 */
export function useCourseLearningQuery(course: CourseDetailsDto) {
  return useQuery({
    queryKey: queryKeys.courseLearning.detail(course.id),
    queryFn: async () => getMockCourseLearning(course),
    staleTime: 30_000,
  });
}
