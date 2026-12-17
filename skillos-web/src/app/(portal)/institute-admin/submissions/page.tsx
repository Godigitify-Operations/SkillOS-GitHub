import { Suspense } from "react";
import type { Metadata } from "next";
import { InstituteSubmissionsPage } from "@/features/institute-submissions/components/institute-submissions-page";
import { InstituteSubmissionsSkeleton } from "@/features/institute-submissions/components/institute-submissions-skeletons";

export const metadata: Metadata = {
  title: "Submissions",
  description: "Review and grade lab and assignment submissions.",
};

export default function Page() {
  return (
    <Suspense fallback={<InstituteSubmissionsSkeleton />}>
      <InstituteSubmissionsPage />
    </Suspense>
  );
}
