import type { Metadata } from "next";
import { InstituteDetailPage } from "@/features/admin-institutes/components/institute-detail-page";

interface Props {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: "Institute",
  description: "An institute's details and the admins who run it.",
};

export default async function Page({ params }: Props) {
  const { id } = await params;
  return <InstituteDetailPage id={id} />;
}
