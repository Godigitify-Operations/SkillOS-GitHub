import type { Metadata } from "next";
import { ResourceDetailPage } from "@/features/institute-courses/components/resource-detail-page";

interface Props {
  params: Promise<{ slug: string; resourceId: string }>;
}

export const metadata: Metadata = {
  title: "Resource Details",
  description: "View and access course documents, external links, and multimedia learning materials.",
};

export default async function Page({ params }: Props) {
  const { slug, resourceId } = await params;
  return <ResourceDetailPage slug={slug} resourceId={resourceId} />;
}
