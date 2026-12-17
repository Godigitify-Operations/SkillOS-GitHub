import { Suspense } from "react";
import type { Metadata } from "next";
import { SubmissionReviewPage } from "@/features/institute-submissions/components/submission-review-page";
import { SubmissionReviewSkeleton } from "@/features/institute-submissions/components/institute-submissions-skeletons";

export const metadata: Metadata = {
  title: "Submission Review",
  description: "Inspect student attempts and record a grade.",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<SubmissionReviewSkeleton />}>
      <SubmissionReviewPage submissionId={id} />
    </Suspense>
  );
}
