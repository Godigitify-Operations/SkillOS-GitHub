import type { Metadata } from "next";
import { AddAssignmentPage } from "@/features/institute-courses/components/add-assignment-page";

interface Props {
  params: Promise<{ slug: string; assignmentId: string }>;
}

export const metadata: Metadata = {
  title: "Edit Assignment",
  description: "Update assignment details, problem statement, and deadlines.",
};

export default async function Page({ params }: Props) {
  const { slug, assignmentId } = await params;
  return <AddAssignmentPage slug={slug} assignmentId={assignmentId} />;
}
