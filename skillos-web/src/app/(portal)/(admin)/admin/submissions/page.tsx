import { Suspense } from "react";
import type { Metadata } from "next";
import { SubmissionsGradingWorkspace } from "@/features/institute-submissions/components/submissions-grading-workspace";
import { InstituteSubmissionsSkeleton } from "@/features/institute-submissions/components/institute-submissions-skeletons";

export const metadata: Metadata = {
  title: "Submissions & Grading",
  description: "Review student submissions, view auto-grading results, and update scores if needed.",
};

export default function Page() {
  return (
    <Suspense fallback={<InstituteSubmissionsSkeleton />}>
      <SubmissionsGradingWorkspace />
    </Suspense>
  );
}
