import type { Metadata } from "next";
import { InstituteDashboardView } from "@/features/institute-dashboard/components/institute-dashboard-view";

export const metadata: Metadata = {
  title: "Institute Admin Dashboard",
  description: "Overview of students, batches, courses, campus license, and recent activity.",
};

export default function InstituteAdminDashboardPage() {
  return <InstituteDashboardView />;
}
