import type { Metadata } from "next";
import { StudentDashboardClient } from "@/app/students/dashboard/student-dashboard-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard | SkillOS",
  robots: { index: false, follow: false },
};

interface Props {
  params: Promise<{ user: string }>;
}

/**
 * Dynamic /{user}/dashboard route (e.g. /students/dashboard, /learner/dashboard).
 * Displays the student dashboard with shell and No Dashboard! placeholder.
 */
export default async function UserDashboardRoute({ params }: Props) {
  await params;
  return <StudentDashboardClient />;
}
