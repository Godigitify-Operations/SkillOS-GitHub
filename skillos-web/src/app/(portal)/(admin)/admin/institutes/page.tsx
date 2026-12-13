import type { Metadata } from "next";
import { AdminInstitutesPage } from "@/features/admin-institutes/components/admin-institutes-page";
import { parseInstitutesListParams } from "@/features/admin-institutes/data/list-params";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = {
  title: "Institutes",
  description: "Onboard partner institutes and invite the admins who run them.",
};

export default async function Page({ searchParams }: Props) {
  return <AdminInstitutesPage initial={parseInstitutesListParams(await searchParams)} />;
}
