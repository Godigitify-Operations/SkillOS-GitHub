import type { Metadata } from "next";
import { AccessGate } from "@/components/shared/access-gate";
import { StudentBatchesPage } from "@/features/cohorts/components/student-batches-page";
import { MenuType, PermissionType } from "@/services/types/enums";

export const metadata: Metadata = {
  title: "Student Batches & Cohorts",
  description: "Create and manage academic batches, assign students, faculty and courses.",
};

export default function Page() {
  return (
    <AccessGate menu={MenuType.InstituteStudents} permission={PermissionType.View}>
      <StudentBatchesPage />
    </AccessGate>
  );
}
