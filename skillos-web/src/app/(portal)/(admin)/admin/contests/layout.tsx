import { AccessGate } from "@/components/shared/access-gate";
import { MenuType } from "@/services/types/enums";

export default function AdminContestsLayout({ children }: { children: React.ReactNode }) {
  return <AccessGate menu={MenuType.InstituteContests}>{children}</AccessGate>;
}
