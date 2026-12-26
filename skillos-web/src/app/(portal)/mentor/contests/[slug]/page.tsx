import type { Metadata } from "next";
import { LiveContestMonitorPage } from "@/features/institute-contests/components/live-contest-monitor-page";

interface Props {
  params: Promise<{ slug: string }>;
}

export const metadata: Metadata = {
  title: "Contest Monitor & Leaderboard",
  description: "Monitor active participants, live leaderboard standings, submissions, and proctoring alerts.",
};

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <LiveContestMonitorPage slug={slug} />;
}
