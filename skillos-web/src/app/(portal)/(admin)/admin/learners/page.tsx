import type { Metadata } from "next";
import { AdminLearnersPage } from "@/features/admin-learners/components/admin-learners-page";

export const metadata: Metadata = {
  title: "Manage Learners & Onboarding",
  description: "Manage learners, batches, and send bulk onboarding invitations.",
};

export default function Page() {
  return <AdminLearnersPage />;
}
