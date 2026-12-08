import type { Metadata } from "next";
import { CohortDetailPage } from "@/features/cohorts/components/cohort-detail-page";

export const metadata: Metadata = {
  title: "Cohort Details",
  description: "Manage cohort students, courses, and settings.",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CohortDetailPage cohortId={id} />;
}
