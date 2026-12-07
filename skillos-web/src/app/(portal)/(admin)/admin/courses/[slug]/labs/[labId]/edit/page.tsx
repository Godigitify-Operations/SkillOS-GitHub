import type { Metadata } from "next";
import { AddLabPage } from "@/features/institute-courses/components/add-lab-page";

interface Props {
  params: Promise<{ slug: string; labId: string }>;
}

export const metadata: Metadata = {
  title: "Edit Lab",
  description: "Update a coding lab's content, starter code, and submission settings.",
};

export default async function Page({ params }: Props) {
  const { slug, labId } = await params;
  return <AddLabPage slug={slug} labId={labId} />;
}
