import type { SubmissionItem } from "./learner-submissions";

/**
 * The enrolled learner's side of an institute course: how far they've got, and the course work
 * around the lessons. The course itself (code, modules, lessons, instructor) is `CourseDetailsDto`.
 */

export type LessonState = "watched" | "in-progress" | "not-started";

export type ResourceKind = "PDF" | "LINK" | "PPT" | "VID";

export interface CourseResource {
  id: string;
  /** 1-based module number the resource belongs to; null for course-wide files. */
  moduleNumber: number | null;
  kind: ResourceKind;
  title: string;
  meta: string;
}

export interface CourseAnnouncement {
  id: string;
  author: string;
  postedAt: string;
  pinned: boolean;
  title: string;
  body: string;
}

export interface CourseLearning {
  /** Keyed by lesson id. A lesson missing from the map has not been started. */
  lessonStates: Record<string, LessonState>;
  positions?: Record<string, number>;
  /** Where "Resume" picks up: the lesson, and the playback position to show. */
  resume: { lessonId: string; position: string } | null;
  /** This course's labs and assignments — the same items the Submissions screen lists. */
  items: SubmissionItem[];
  resources: CourseResource[];
  announcements: CourseAnnouncement[];
  coInstructor: string | null;
  officeHours: string | null;
}
