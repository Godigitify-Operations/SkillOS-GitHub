import type { Metadata } from "next";
import { CodeStudioPage } from "@/features/code-studio/components/code-studio-page";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Code Studio | University Student Portal",
  description: "Manage assignments, track performance, and solve coding problems on Techlearns Code Studio.",
  robots: { index: false, follow: false },
};

/**
 * Dedicated Student Code Studio Route (/students/code-studio):
 * Renders directly inside the unified StudentPortalLayout application shell.
 */
export default function StudentCodeStudioPage() {
  return <CodeStudioPage />;
}
