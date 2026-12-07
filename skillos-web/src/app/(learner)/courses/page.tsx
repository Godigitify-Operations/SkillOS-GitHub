import { Suspense } from "react";
import type { Metadata } from "next";
import {
  StudentCoursesClient,
  StudentCoursesSkeleton,
} from "@/features/courses/components/student-courses-client";


export const metadata: Metadata = {
  title: "Courses",
  description: "Explore curated courses, syllabus, and career tracks on Techlearns.",
  robots: { index: false, follow: false },
};

/**
 * Shared Courses Route (/courses):
 * Dispatches between University Courses and Working Professional Courses based on profile.
 */
export default function StudentCoursesPage() {
  return (
    <Suspense fallback={<StudentCoursesSkeleton />}>
      <StudentCoursesClient />
    </Suspense>
  );
}
