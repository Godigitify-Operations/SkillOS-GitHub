import { Suspense } from "react";
import type { Metadata } from "next";
import { InstituteSubmissionsPage } from "@/features/institute-submissions/components/institute-submissions-page";

export const metadata: Metadata = {
  title: "Submissions",
  description: "Review and grade lab and assignment submissions.",
};

export default function Page() {
  return (
    <Suspense>
      <InstituteSubmissionsPage />
    </Suspense>
  );
}
