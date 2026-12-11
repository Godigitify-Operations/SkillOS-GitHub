import type { CourseDetailsDto } from "@/services/courses-api";
import { getMockSubmissionsOverview } from "@/features/submissions/data/mock-submissions";
import type { CourseAnnouncement, CourseLearning, CourseResource, LessonState } from "./types";

/**
 * MOCK: the backend has no lesson progress, course resources or announcements yet.
 *
 * Built from the real course so the screen reads true to it: progress is laid over the course's own
 * lessons (the first ~45% watched, the next one in progress), and resources are named after its own
 * modules. Labs and assignments come from the Submissions mock — matched by course code, falling
 * back to its first course so the tabs have something to show in development.
 */

const SHARE_WATCHED = 0.45;

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3_600_000).toISOString();
}

export function getMockCourseLearning(course: CourseDetailsDto): CourseLearning {
  const lessons = [...course.modules]
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .flatMap((m) => [...m.lessons].sort((a, b) => a.orderIndex - b.orderIndex));

  const watched = Math.floor(lessons.length * SHARE_WATCHED);
  const lessonStates: Record<string, LessonState> = {};
  lessons.forEach((lesson, index) => {
    if (index < watched) lessonStates[lesson.id] = "watched";
    else if (index === watched) lessonStates[lesson.id] = "in-progress";
  });
  const resumeLesson = lessons[watched];

  const overview = getMockSubmissionsOverview();
  const code = (course.courseCode ?? "").toLowerCase();
  const match = overview.courses.find((c) => c.code.toLowerCase() === code) ?? overview.courses[0];
  const items = overview.items.filter((item) => item.courseId === match?.id);

  const modules = [...course.modules].sort((a, b) => a.orderIndex - b.orderIndex);
  const resources: CourseResource[] = modules.slice(0, 3).flatMap((m, i) => [
    {
      id: `${m.id}-slides`,
      moduleNumber: i + 1,
      kind: "PDF" as const,
      title: `Lecture slides – ${m.title}`,
      meta: `Module ${i + 1} · ${(1.4 + i * 0.5).toFixed(1)} MB`,
    },
    {
      id: `${m.id}-practice`,
      moduleNumber: i + 1,
      kind: i % 2 === 0 ? ("PDF" as const) : ("PPT" as const),
      title: `Practice sheet – ${m.title}`,
      meta: `Module ${i + 1} · ${420 + i * 110} KB`,
    },
  ]);
  resources.push({
    id: "syllabus",
    moduleNumber: null,
    kind: "PDF",
    title: "Course syllabus & grading policy",
    meta: "Course · 420 KB",
  });

  const instructor = course.instructor?.name ?? "Your instructor";
  const nextLab = items.find((i) => i.kind === "lab" && i.status === "todo" && i.dueAt);
  const announcements: CourseAnnouncement[] = [
    {
      id: "a1",
      author: instructor,
      postedAt: hoursAgo(2),
      pinned: true,
      title: nextLab ? `${nextLab.code} deadline update` : "Welcome to the course",
      body: nextLab
        ? `Several of you asked for more time on “${nextLab.title}”. The deadline in your Labs tab is the one that counts.`
        : "Lessons unlock week by week. Check the Curriculum tab for what's open now.",
    },
    {
      id: "a2",
      author: "R. Mehta",
      postedAt: hoursAgo(24 * 7),
      pinned: false,
      title: "Extra revision session",
      body: "Optional revision session on Friday, 4 PM in Lab 2. Slides will be added under Resources.",
    },
  ];

  return {
    lessonStates,
    resume: resumeLesson ? { lessonId: resumeLesson.id, position: "12:40" } : null,
    items,
    resources,
    announcements,
    coInstructor: "R. Mehta",
    officeHours: "Tue & Thu, 3–5 PM",
  };
}
