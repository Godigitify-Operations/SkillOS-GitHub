import type { Http } from "@/api/core/http";
import type { CourseDetailsDto, CourseSummaryDto, UniversityCoursesQueryParams, UniversityCoursesResponseDto } from "./courses-api";
import type { CourseLearning } from "./types/learner-courses";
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
export interface EnrollCourseResponse {
  enrolled: boolean;
  enrolledAt: string;
}
export interface MonthlyLearningHoursDto {
  label: string;
  hours: number;
}
export interface SemesterCourseProgressDto {
  programmeCourseId: string;
  slug: string;
  title: string;
  courseCode: string;
  status: "Completed" | "In Progress" | "Pending";
}
export interface UpcomingDeadlineDto {
  id: string;
  title: string;
  kind: string;
  dueAtUtc: string;
  courseSlug: string;
}
export interface LearningProgressSummaryDto {
  coursesInProgress: number;
  totalSemesterCourses: number;
  progressPercent: number;
  certificatesEarned: number;
  learningHoursThisSemester: number;
  monthlyHours: MonthlyLearningHoursDto[];
  completedSemesterCourses: number;
  semesterCourses: SemesterCourseProgressDto[];
  upcomingDeadlines: UpcomingDeadlineDto[];
}

export function createLearnerCoursesApi(http: Http) {
  return {
    list: (params: UniversityCoursesQueryParams = {}, signal?: AbortSignal) =>
      http.get<LearnerCoursesResponse>(API_PATH.LEARNER_COURSES.LIST, { ...params }, signal),
    enrolled: (signal?: AbortSignal) =>
      http.get<CourseSummaryDto[]>(API_PATH.LEARNER_COURSES.ENROLLED, undefined, signal),
    detail: (slug: string, signal?: AbortSignal) =>
      http.get<LearnerCourseResponse>(API_PATH.LEARNER_COURSES.DETAIL.replace("{slug}", encodeURIComponent(slug)), undefined, signal),
    enroll: (slug: string) =>
      http.post<EnrollCourseResponse>(API_PATH.LEARNER_COURSES.ENROLL.replace("{slug}", encodeURIComponent(slug)), {}),
    playback: (id: string) => http.getById<{ url: string }>(API_PATH.LEARNER_COURSES.PLAYBACK, id),
    download: (id: string) => http.getById<{ url: string }>(API_PATH.LEARNER_COURSES.DOWNLOAD, id),
    progress: (id: string, positionSeconds: number, completed: boolean) =>
      http.put<{ status: string; positionSeconds: number }>(API_PATH.LEARNER_COURSES.PROGRESS.replace("{id}", id), { positionSeconds, completed }),
    learningProgress: (signal?: AbortSignal) =>
      http.get<LearningProgressSummaryDto>(API_PATH.LEARNER_COURSES.LEARNING_PROGRESS, undefined, signal),
  };
}
