"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import type { CourseDetailsDto } from "@/services/courses-api";
import type { CourseLearning } from "../data/types";

const EMPTY_COURSE_LEARNING: CourseLearning = {
  lessonStates: {},
  resume: null,
  items: [],
  resources: [],
  announcements: [],
  coInstructor: null,
  officeHours: null,
};

/**
 * The learner's progress and course work for one institute course.
 *
 * Returns an empty `CourseLearning` shape until learner progress/work endpoints exist, so real
 * course curriculum from `CourseDetailsDto` renders alongside clean empty fallbacks instead of
 * fabricated progress, resources, or announcements.
 */
export function useCourseLearningQuery(course: CourseDetailsDto) {
  return useQuery({
    queryKey: queryKeys.courseLearning.detail(course.id),
    queryFn: async (): Promise<CourseLearning> => EMPTY_COURSE_LEARNING,
    staleTime: 30_000,
  });
}
