import type { Metadata } from "next";
import { ContestSystemCheckPage } from "@/features/contests/components/contest-system-check-page";

interface SystemCheckPageProps {
  params: Promise<{ slug: string }>;
}

export const metadata: Metadata = {
  title: "System Check",
  robots: { index: false, follow: false },
};

export default async function SystemCheckPage({
  params,
}: SystemCheckPageProps) {
  const { slug } = await params;
  return <ContestSystemCheckPage slug={decodeURIComponent(slug)} />;
}
