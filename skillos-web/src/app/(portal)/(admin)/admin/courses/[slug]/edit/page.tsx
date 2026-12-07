import type { Metadata } from "next";
import { EditCoursePage } from "@/features/institute-courses/components/edit-course-page";

interface Props {
  params: Promise<{ slug: string }>;
}

export const metadata: Metadata = {
  title: "Edit Course",
  description: "Update course details, department mapping, and curriculum parameters.",
};

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <EditCoursePage slug={slug} />;
}
