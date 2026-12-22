import type { Metadata } from "next";
import { AssignmentDetailPage } from "@/features/institute-courses/components/assignment-detail-page";

interface Props {
  params: Promise<{ slug: string; assignmentId: string }>;
}

export const metadata: Metadata = {
  title: "Assignment Details",
  description: "View and review course assignment problem statements, deadlines, and student submissions.",
};

export default async function Page({ params }: Props) {
  const { slug, assignmentId } = await params;
  return <AssignmentDetailPage slug={slug} assignmentId={assignmentId} />;
}
