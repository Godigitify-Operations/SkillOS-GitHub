import type { Metadata } from "next";
import { AdminInstitutesPage } from "@/features/admin-institutes/components/admin-institutes-page";

export const metadata: Metadata = {
  title: "Institutes",
  description: "Onboard partner institutes and invite the admins who run them.",
};

export default function Page() {
  return <AdminInstitutesPage />;
}
