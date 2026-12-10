import type { Metadata } from "next";
import { ProgrammesTablePage } from "@/features/programmes/components/programmes-table-page";

export const metadata: Metadata = {
  title: "Programmes",
  description: "Manage degree programmes in SkillOS.",
};

export default function Page() {
  return <ProgrammesTablePage />;
}
