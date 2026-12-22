import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SubmissionReviewPage } from "@/features/institute-submissions/components/submission-review-page";
import { SubmissionReviewSkeleton } from "@/features/institute-submissions/components/institute-submissions-skeletons";
import { isValidGuid } from "@/features/institute-submissions/utils/submission-format";

export const metadata: Metadata = {
  title: "Grade & Review Submission",
  description: "Review submitted work and provide marks and feedback.",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidGuid(id)) notFound();

  return (
    <Suspense fallback={<SubmissionReviewSkeleton />}>
      <SubmissionReviewPage key={id} submissionId={id} />
    </Suspense>
  );
}
