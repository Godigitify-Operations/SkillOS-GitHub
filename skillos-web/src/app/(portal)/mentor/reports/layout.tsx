import { AccessGate } from "@/components/shared/access-gate";
import { MenuType } from "@/services/types/enums";

/** Hides the reports from users without the Reports grant. A UX convenience; the API is the boundary. */
export default function InstituteReportsLayout({ children }: { children: React.ReactNode }) {
  return <AccessGate menu={MenuType.InstituteReports}>{children}</AccessGate>;
}
