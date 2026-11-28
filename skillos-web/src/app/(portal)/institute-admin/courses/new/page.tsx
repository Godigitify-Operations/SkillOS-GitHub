import type { Metadata } from "next";
import { AddCoursePage } from "@/features/institute-courses/components/add-course-page";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Register New Course — College Portal",
  description: "Register a new course, assign department and semester, and build curriculum.",
};

export default function Page() {
  return <AddCoursePage />;
}
