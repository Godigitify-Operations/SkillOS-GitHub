import type { Metadata } from "next";
import { AddModulePage } from "@/features/institute-courses/components/add-module-page";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Add Module — ${slug}`,
    description: "Create a curriculum module and structure its lessons, videos, and media.",
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <AddModulePage slug={slug} />;
}
