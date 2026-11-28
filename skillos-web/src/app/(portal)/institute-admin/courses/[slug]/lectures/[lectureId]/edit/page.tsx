import type { Metadata } from "next";
import { AddLecturePage } from "@/features/institute-courses/components/add-lecture-page";

interface Props {
  params: Promise<{ slug: string; lectureId: string }>;
}

export const metadata: Metadata = {
  title: "Edit Lecture",
  description: "Update lecture title, video recording, and module parameters.",
};

export default async function Page({ params }: Props) {
  const { slug, lectureId } = await params;
  return <AddLecturePage slug={slug} lectureId={lectureId} />;
}
