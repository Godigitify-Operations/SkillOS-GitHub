import { AccessGate } from "@/components/shared/access-gate";
import { MenuType } from "@/services/types/enums";

export default function AdminInstitutesLayout({ children }: { children: React.ReactNode }) {
  return <AccessGate menu={MenuType.ManageInstitutes}>{children}</AccessGate>;
}
