import type { Metadata } from "next";
import { AccessGate } from "@/components/shared/access-gate";
import { ContestDetailsPage } from "@/features/institute-contests/components/contest-details-page";
import { MenuType, PermissionType } from "@/services/types/enums";

interface Props {
  params: Promise<{ slug: string }>;
}

export const metadata: Metadata = {
  title: "Contest Details & Roster",
  description: "View full contest configuration, linked cohorts, enrolled students, and problem setup.",
};

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return (
    <AccessGate menu={MenuType.InstituteContests} permission={PermissionType.View}>
      <ContestDetailsPage slug={slug} />
    </AccessGate>
  );
}
