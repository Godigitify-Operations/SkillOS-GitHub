import type { Metadata } from "next";
import { AccessGate } from "@/components/shared/access-gate";
import { CohortDetailPage } from "@/features/cohorts/components/cohort-detail-page";
import { MenuType, PermissionType } from "@/services/types/enums";

export const metadata: Metadata = {
  title: "Batch Details",
  description: "Manage batch students, courses, mentors, and settings.",
};

export default async function AdminBatchDetailRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <AccessGate menu={MenuType.ManageLearners} permission={PermissionType.View}>
      <CohortDetailPage cohortId={id} />
    </AccessGate>
  );
}
