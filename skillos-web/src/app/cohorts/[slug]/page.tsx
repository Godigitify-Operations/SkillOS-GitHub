import type { Metadata } from "next";
import { PublicCohortPage } from "@/features/cohorts/components/public-cohort-page";

export const metadata: Metadata = {
  title: "Public Cohort",
  description: "View cohort details, schedule, seats, and enroll.",
};

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PublicCohortPage slug={slug} />;
}
