import type { Metadata } from "next";
import { AddLabPage } from "@/features/institute-courses/components/add-lab-page";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Add Lab — ${slug}`,
    description: "Create a coding lab with learning content, starter code, and submission settings.",
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <AddLabPage slug={slug} />;
}

