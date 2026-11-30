import type { Metadata } from "next";
import { AddAssignmentPage } from "@/features/institute-courses/components/add-assignment-page";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Add Assignment — ${slug}`,
    description: "Create an assignment with problem statements, total points, and deadlines.",
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <AddAssignmentPage slug={slug} />;
}
