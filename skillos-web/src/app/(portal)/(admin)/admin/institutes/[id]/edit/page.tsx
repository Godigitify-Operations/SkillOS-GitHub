import type { Metadata } from "next";
import { AccessGate } from "@/components/shared/access-gate";
import { EditInstitutePage } from "@/features/admin-institutes/components/institute-form-page";
import { MenuType, PermissionType } from "@/services/types/enums";

interface Props {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: "Edit institute",
  description: "Update an institute's details.",
};

export default async function Page({ params }: Props) {
  const { id } = await params;
  return (
    <AccessGate menu={MenuType.ManageInstitutes} permission={PermissionType.Edit}>
      <EditInstitutePage id={id} />
    </AccessGate>
  );
}
