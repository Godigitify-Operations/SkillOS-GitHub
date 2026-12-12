import type { Metadata } from "next";
import { ContestWaitingRoomPage } from "@/features/contests/components/contest-waiting-room-page";

interface WaitingRoomPageProps {
  params: Promise<{ slug: string }>;
}

export const metadata: Metadata = {
  title: "Test Waiting Room",
  robots: { index: false, follow: false },
};

export default async function WaitingRoomPage({
  params,
}: WaitingRoomPageProps) {
  const { slug } = await params;
  return <ContestWaitingRoomPage slug={decodeURIComponent(slug)} />;
}
