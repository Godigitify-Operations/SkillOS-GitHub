import type { Metadata } from "next";
import { CoursesPage } from "@/features/courses/components/courses-page";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "University Courses",
  description: "Browse curriculum-aligned university courses and skill tracks on SkillOS.",
  robots: { index: false, follow: false },
};

/**
 * Portal Learner Courses Page:
 * Renders the full Courses experience matching Figma Node #338:5720.
 */
export default function Page() {
  return <CoursesPage />;
}
