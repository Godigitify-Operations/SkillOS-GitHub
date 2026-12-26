import type { Metadata } from "next";
import { AccessGate } from "@/components/shared/access-gate";
import { CreateContestPage } from "@/features/institute-contests/components/create-contest-page";
import { MenuType, PermissionType } from "@/services/types/enums";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ contestId?: string }>;
}

export const metadata: Metadata = {
  title: "Edit Contest",
  description: "Update contest details, schedule, problems, scoring, and target cohorts.",
};

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const { contestId } = await searchParams;
  return (
    <AccessGate menu={MenuType.InstituteContests} permission={PermissionType.Edit}>
      <CreateContestPage editSlug={slug} editContestId={contestId} />
    </AccessGate>
  );
}
