import type { Metadata } from "next";
import { AddResourcePage } from "@/features/institute-courses/components/add-resource-page";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Add Resource — ${slug}`,
    description: "Upload learning resources, slide decks, PDFs, reference links, and media files.",
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <AddResourcePage slug={slug} />;
}
