import type { Metadata } from "next";
import { ContestDetailsPage } from "@/features/institute-contests/components/contest-details-page";

interface Props {
  params: Promise<{ slug: string }>;
}

export const metadata: Metadata = {
  title: "Contest Details & Roster",
  description: "View full contest configuration, linked cohorts, enrolled students, and problem setup.",
};

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <ContestDetailsPage slug={slug} />;
}
