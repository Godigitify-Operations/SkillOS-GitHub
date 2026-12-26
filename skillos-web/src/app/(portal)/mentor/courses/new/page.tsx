import type { Metadata } from "next";
import { AddCoursePage } from "@/features/institute-courses/components/add-course-page";

export const metadata: Metadata = {
  title: "Create New Course",
  description: "Create a new course and build its curriculum in SkillOS.",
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
