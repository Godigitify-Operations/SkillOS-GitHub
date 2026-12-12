import type { Metadata } from "next";
import { ContestDetailsEntryPage } from "@/features/contests/components/contest-details-entry-page";

interface ContestDetailsPageProps {
  params: Promise<{ slug: string }>;
}

export const metadata: Metadata = {
  title: "Contest Details & Entry",
  robots: { index: false, follow: false },
};

export default async function ContestDetailsPage({
  params,
}: ContestDetailsPageProps) {
  const { slug } = await params;
  return <ContestDetailsEntryPage slug={decodeURIComponent(slug)} />;
}
