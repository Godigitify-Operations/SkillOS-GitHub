import type { Metadata } from "next";
import { AccessGate } from "@/components/shared/access-gate";
import { CreateInstitutePage } from "@/features/admin-institutes/components/institute-form-page";
import { MenuType, PermissionType } from "@/services/types/enums";

export const metadata: Metadata = {
  title: "Add institute",
  description: "Register a partner institute and invite its admin.",
};

export default function Page() {
  return (
    <AccessGate menu={MenuType.ManageInstitutes} permission={PermissionType.Add}>
      <CreateInstitutePage />
    </AccessGate>
  );
}
