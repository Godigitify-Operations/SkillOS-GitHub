import type { Metadata } from "next";
import { StudentCoursesClient } from "@/features/courses/components/student-courses-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "University Courses",
  description: "Browse university courses and syllabus for Chandigarh University B.Tech CSE.",
  robots: { index: false, follow: false },
};

/**
 * Direct Student Courses Route (/students/courses):
 * Dedicated full-screen view matching Figma Node #338:5720.
 */
export default function StudentCoursesPage() {
  return <StudentCoursesClient />;
}
