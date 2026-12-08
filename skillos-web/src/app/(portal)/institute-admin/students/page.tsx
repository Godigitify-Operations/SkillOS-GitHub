import type { Metadata } from "next";
import { StudentBatchesPage } from "@/features/cohorts/components/student-batches-page";

export const metadata: Metadata = {
  title: "Student Batches & Cohorts",
  description: "Create and manage academic batches, assign students, faculty and courses.",
};

export default function Page() {
  return <StudentBatchesPage />;
}
