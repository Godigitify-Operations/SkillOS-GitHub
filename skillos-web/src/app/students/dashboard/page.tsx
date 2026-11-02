import type { Metadata } from "next";
import { StudentDashboardClient } from "./student-dashboard-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Student Dashboard | SkillOS",
  description: "SkillOS Student Learning Operating System - Dashboard in Active Development",
  robots: { index: false, follow: false },
};

export default function StudentDashboardPage() {
  return <StudentDashboardClient />;
}
