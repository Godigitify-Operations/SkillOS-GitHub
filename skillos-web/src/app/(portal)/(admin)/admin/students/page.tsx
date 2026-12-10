import type { Metadata } from "next";
import { AccessGate } from "@/components/shared/access-gate";
import { AdminLearnersPage } from "@/features/admin-learners/components/admin-learners-page";
import { MenuType, PermissionType } from "@/services/types/enums";

export const metadata: Metadata = {
  title: "Manage Students & Onboarding",
  description: "Manage students, batches, and send bulk onboarding invitations.",
};

export default function Page() {
  return (
    <AccessGate menu={MenuType.ManageLearners} permission={PermissionType.View}>
      <AdminLearnersPage />
    </AccessGate>
  );
}
