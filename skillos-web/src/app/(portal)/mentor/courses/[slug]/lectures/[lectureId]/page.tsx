import type { Metadata } from "next";
import { LectureDetailPage } from "@/features/institute-courses/components/lecture-detail-page";

interface Props {
  params: Promise<{ slug: string; lectureId: string }>;
}

export const metadata: Metadata = {
  title: "Lecture Details",
  description: "View lecture streaming recording, learning resources, and curriculum materials.",
};

export default async function Page({ params }: Props) {
  const { slug, lectureId } = await params;
  return <LectureDetailPage slug={slug} lectureId={lectureId} />;
}
