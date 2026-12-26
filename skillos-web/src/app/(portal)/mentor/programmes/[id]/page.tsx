import { AccessGate } from "@/components/shared/access-gate";
import { ProgrammeDetailPage } from "@/features/programmes/components/programme-detail-page";
import { MenuType } from "@/services/types/enums";

export default async function InstituteProgrammeDetailRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <AccessGate menu={MenuType.InstituteProgrammes}>
      <ProgrammeDetailPage programmeId={id} />
    </AccessGate>
  );
}
