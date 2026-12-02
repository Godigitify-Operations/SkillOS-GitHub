import type { Metadata } from "next";
import { AddResourcePage } from "@/features/institute-courses/components/add-resource-page";

interface Props {
  params: Promise<{ slug: string; resourceId: string }>;
}

export const metadata: Metadata = {
  title: "Edit Resource",
  description: "Update resource details, placement, or attached file.",
};

export default async function Page({ params }: Props) {
  const { slug, resourceId } = await params;
  return <AddResourcePage slug={slug} resourceId={resourceId} />;
}
