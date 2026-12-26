import type { Metadata } from "next";
import { AccessGate } from "@/components/shared/access-gate";
import { AdminMentorsPage } from "@/features/admin-mentors/components/admin-mentors-page";
import { MenuType, PermissionType } from "@/services/types/enums";

export const metadata: Metadata = {
  title: "SkillOS Mentors",
  description: "Invite and manage mentors for standalone SkillOS courses.",
};

export default function Page() {
  return (
    <AccessGate menu={MenuType.ManageMentors} permission={PermissionType.View}>
      <AdminMentorsPage />
    </AccessGate>
  );
}
