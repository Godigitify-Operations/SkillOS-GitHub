import { AccessGate } from "@/components/shared/access-gate";
import { MenuType } from "@/services/types/enums";

export default function InstituteContestsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AccessGate menu={MenuType.InstituteContests}>{children}</AccessGate>;
}
