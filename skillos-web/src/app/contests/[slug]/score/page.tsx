import type { Metadata } from "next";
import { ContestScorePage } from "@/features/contests/components/contest-score-page";

interface ContestScoreRouteProps {
  params: Promise<{ slug: string }>;
}

export const metadata: Metadata = {
  title: "Assessment Score",
  robots: { index: false, follow: false },
};

export default async function ContestScoreRoute({
  params,
}: ContestScoreRouteProps) {
  const { slug } = await params;
  return <ContestScorePage slug={decodeURIComponent(slug)} />;
}
