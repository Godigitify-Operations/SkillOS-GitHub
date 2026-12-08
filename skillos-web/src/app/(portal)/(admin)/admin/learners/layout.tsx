import { AccessGate } from "@/components/shared/access-gate";
import { MenuType } from "@/services/types/enums";

export default function AdminLearnersLayout({ children }: { children: React.ReactNode }) {
  return <AccessGate menu={MenuType.ManageLearners}>{children}</AccessGate>;
}
