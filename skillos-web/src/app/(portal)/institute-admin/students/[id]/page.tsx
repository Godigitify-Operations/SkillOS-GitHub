import type { Metadata } from "next";
import { AccessGate } from "@/components/shared/access-gate";
import { CohortDetailPage } from "@/features/cohorts/components/cohort-detail-page";
import { MenuType, PermissionType } from "@/services/types/enums";

export const metadata: Metadata = {
  title: "Cohort Details",
  description: "Manage cohort students, courses, and settings.",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AccessGate menu={MenuType.InstituteStudents} permission={PermissionType.View}>
      <CohortDetailPage cohortId={id} />
    </AccessGate>
  );
}
