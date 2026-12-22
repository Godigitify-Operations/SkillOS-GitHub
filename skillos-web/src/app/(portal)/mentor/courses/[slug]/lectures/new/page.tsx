import type { Metadata } from "next";
import { AddLecturePage } from "@/features/institute-courses/components/add-lecture-page";

interface Props {
  params: Promise<{ slug: string }>;
}

export const metadata: Metadata = {
  title: "Add New Lecture",
  description: "Create and attach a new video lecture to a curriculum module.",
};

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <AddLecturePage slug={slug} />;
}
