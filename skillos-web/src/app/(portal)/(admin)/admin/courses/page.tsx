import type { Metadata } from "next";
import { InstituteCoursesTablePage } from "@/features/institute-courses/components/institute-courses-table-page";

export const metadata: Metadata = {
  title: "Courses",
  description: "Manage college courses and lab curriculum in SkillOS.",
};

export default function Page() {
  return <InstituteCoursesTablePage />;
}

