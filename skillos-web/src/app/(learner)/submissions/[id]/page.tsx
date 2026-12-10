import type { Metadata } from "next";
import { SubmissionDetailPage } from "@/features/submissions/components/submission-detail-page";

interface Props {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: "Submission",
  description: "A lab or assignment: its brief, your attempts, test results, AI checks and grade.",
  robots: { index: false, follow: false },
};

export default async function StudentSubmissionDetailPage({ params }: Props) {
  const { id } = await params;
  return <SubmissionDetailPage id={id} />;
}
