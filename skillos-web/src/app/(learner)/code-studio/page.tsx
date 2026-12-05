import type { Metadata } from "next";
import { StudentCodeStudioClient } from "@/features/code-studio/components/student-code-studio-client";


export const metadata: Metadata = {
  title: "Code Studio",
  description: "Manage assignments, track performance, and solve coding problems on Techlearns Code Studio.",
  robots: { index: false, follow: false },
};

/**
 * Code Studio Route (/code-studio):
 * Dedicated view matching Figma Frame #452:1252 ("code flow university student").
 */
export default function StudentCodeStudioPage() {
  return <StudentCodeStudioClient />;
}

