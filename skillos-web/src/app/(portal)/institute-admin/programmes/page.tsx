import type { Metadata } from "next";
import { ProgrammesTablePage } from "@/features/programmes/components/programmes-table-page";

export const metadata: Metadata = {
  title: "Programmes",
  description: "Manage degree programmes offered by your institute in SkillOS.",
};

export default function Page() {
  return <ProgrammesTablePage />;
}
