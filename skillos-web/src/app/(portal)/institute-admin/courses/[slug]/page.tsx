import type { Metadata } from "next";
import { CourseContentManagerPage } from "@/features/institute-courses/components/course-content-manager-page";

interface Props {
  params: Promise<{ slug: string }>;
}

export const metadata: Metadata = {
  title: "Manage Course",
  description: "Manage course labs, modules, resources, and grading settings.",
};

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <CourseContentManagerPage slug={slug} />;
}

