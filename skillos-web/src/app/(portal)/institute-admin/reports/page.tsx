import type { Metadata } from "next";
import { ReportsHubPage } from "@/features/institute-reports/components/reports-hub-page";

export const metadata: Metadata = {
  title: "Reports",
  description: "Academic, assessment, engagement and administration reports for your institute.",
};

export default function Page() {
  return <ReportsHubPage />;
}
