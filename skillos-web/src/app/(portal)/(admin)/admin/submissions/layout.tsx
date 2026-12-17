import { AccessGate } from "@/components/shared/access-gate";
import { MenuType } from "@/services/types/enums";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AccessGate menu={MenuType.AdminDashboard}>{children}</AccessGate>;
}
