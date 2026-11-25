import type { Metadata } from "next";
import { InstituteStudentsPage } from "@/features/institute-students/components/institute-students-page";

export const metadata: Metadata = {
  title: "Institute Students & Cohorts",
  description: "Manage university students, batches, and send bulk onboarding invitations.",
};

export default function Page() {
  return <InstituteStudentsPage />;
}
