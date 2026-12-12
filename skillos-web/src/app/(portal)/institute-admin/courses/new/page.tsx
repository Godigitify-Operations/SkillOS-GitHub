import type { Metadata } from "next";
import { AddCoursePage } from "@/features/institute-courses/components/add-course-page";


export const metadata: Metadata = {
  title: "Register New Course — College Portal",
  description: "Register a new course, assign department and semester, and build curriculum.",
};

interface PageProps {
  searchParams: Promise<{ programmeId?: string; batchId?: string }>;
}

export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;
  return (
    <AddCoursePage
      initialProgrammeId={params.programmeId ?? ""}
      initialBatchId={params.batchId ?? ""}
    />
  );
}
