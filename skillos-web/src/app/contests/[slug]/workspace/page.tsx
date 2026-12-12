import type { Metadata } from "next";
import { ContestWorkspacePage } from "@/features/contests/components/contest-workspace-page";

interface ContestWorkspaceRouteProps {
  params: Promise<{ slug: string }>;
}

export const metadata: Metadata = {
  title: "Coding Assessment Workspace",
  robots: { index: false, follow: false },
};

export default async function ContestWorkspaceRoute({
  params,
}: ContestWorkspaceRouteProps) {
  const { slug } = await params;
  return <ContestWorkspacePage slug={decodeURIComponent(slug)} />;
}
