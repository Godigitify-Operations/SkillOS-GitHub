import type { Metadata } from "next";
import { InstituteContestsCatalogPage } from "@/features/institute-contests/components/institute-contests-catalog-page";

export const metadata: Metadata = {
  title: "Institute Contests",
  description: "Host and monitor college coding contests, lab exams, and live leaderboards in SkillOS.",
};

export default function Page() {
  return <InstituteContestsCatalogPage />;
}
