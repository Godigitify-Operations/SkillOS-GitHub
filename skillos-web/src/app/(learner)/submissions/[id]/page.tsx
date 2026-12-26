import type { Metadata } from "next";
import { ContestSubmissionResultPage } from "@/features/submissions/components/contest-submission-result-page";
import { SubmissionDetailPage } from "@/features/submissions/components/submission-detail-page";

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ source?: string }>;
}

export const metadata: Metadata = {
  title: "Submission",
  description: "Your lab, assignment, or assessment result: brief, attempts, test results, and grade.",
  robots: { index: false, follow: false },
};

export default async function StudentSubmissionDetailPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { source } = await searchParams;
  if (source === "contest") {
    return <ContestSubmissionResultPage contestId={id} />;
  }
  return <SubmissionDetailPage id={id} />;
}
