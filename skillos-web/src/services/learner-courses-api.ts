import type { Http } from "@/api/core/http";
import type { CourseDetailsDto, UniversityCoursesQueryParams, UniversityCoursesResponseDto } from "./courses-api";
import type { CourseLearning } from "@/features/course-learning/data/types";
import { API_PATH } from "./apipath";

export interface LearnerCoursesResponse extends UniversityCoursesResponseDto {
  allowedSemester: number;
  cohortId: string;
  batchName: string;
  configuredSemesters: number[];
}
export interface LearnerCourseResponse {
  course: CourseDetailsDto;
  learning: CourseLearning;
  programmeCourseId: string;
}
export function createLearnerCoursesApi(http: Http) {
  return {
    list: (params: UniversityCoursesQueryParams = {}, signal?: AbortSignal) =>
      http.get<LearnerCoursesResponse>(API_PATH.LEARNER_COURSES.LIST, { ...params }, signal),
    detail: (slug: string, signal?: AbortSignal) =>
      http.get<LearnerCourseResponse>(API_PATH.LEARNER_COURSES.DETAIL.replace("{slug}", encodeURIComponent(slug)), undefined, signal),
    playback: (id: string) => http.getById<{ url: string }>(API_PATH.LEARNER_COURSES.PLAYBACK, id),
    download: (id: string) => http.getById<{ url: string }>(API_PATH.LEARNER_COURSES.DOWNLOAD, id),
    progress: (id: string, positionSeconds: number, completed: boolean) =>
      http.put<{ status: string; positionSeconds: number }>(API_PATH.LEARNER_COURSES.PROGRESS.replace("{id}", id), { positionSeconds, completed }),
  };
}
