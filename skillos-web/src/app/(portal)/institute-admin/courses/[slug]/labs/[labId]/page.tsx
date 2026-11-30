import type { Metadata } from "next";
import { LabDetailPage } from "@/features/institute-courses/components/lab-detail-page";

interface Props {
  params: Promise<{ slug: string; labId: string }>;
}

export const metadata: Metadata = {
  title: "Lab Details",
  description: "View and review coding lab problem statements, test cases, and student submissions.",
};

export default async function Page({ params }: Props) {
  const { slug, labId } = await params;
  return <LabDetailPage slug={slug} labId={labId} />;
}
