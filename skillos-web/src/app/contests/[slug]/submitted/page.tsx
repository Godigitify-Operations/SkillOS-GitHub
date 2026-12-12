import type { Metadata } from "next";
import { ContestSubmittedPage } from "@/features/contests/components/contest-submitted-page";

interface ContestSubmittedRouteProps {
  params: Promise<{ slug: string }>;
}

export const metadata: Metadata = {
  title: "Test Submitted",
  robots: { index: false, follow: false },
};

export default async function ContestSubmittedRoute({
  params,
}: ContestSubmittedRouteProps) {
  const { slug } = await params;
  return <ContestSubmittedPage slug={decodeURIComponent(slug)} />;
}
