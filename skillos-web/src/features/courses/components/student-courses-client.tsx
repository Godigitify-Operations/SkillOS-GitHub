"use client";

import { StudentPageLayout } from "@/components/layout/student-page-layout";
import { CoursesPage } from "@/features/courses/components/courses-page";

/**
 * Dedicated Student Courses Shell:
 * Uses the shared StudentPageLayout (identical navbar, searchbar, notification, and sidebar).
 */
export function StudentCoursesClient() {
  return (
    <StudentPageLayout>
      <CoursesPage />
    </StudentPageLayout>
  );
}
