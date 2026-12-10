import type { Metadata } from "next";
import { SubmissionsPage } from "@/features/submissions/components/submissions-page";

export const metadata: Metadata = {
  title: "Submissions",
  description: "Your labs and assignments across every course: what's due, what's awaiting a grade, and your feedback.",
  robots: { index: false, follow: false },
};

export default function StudentSubmissionsPage() {
  return <SubmissionsPage />;
}
