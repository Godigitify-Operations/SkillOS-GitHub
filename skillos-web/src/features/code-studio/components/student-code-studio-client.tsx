"use client";

import { StudentPageLayout } from "@/components/layout/student-page-layout";
import { CodeStudioPage } from "./code-studio-page";

/**
 * Dedicated Student Code Studio Shell:
 * Uses the shared StudentPageLayout (identical navbar, searchbar, notification, and sidebar).
 */
export function StudentCodeStudioClient() {
  return (
    <StudentPageLayout>
      <CodeStudioPage />
    </StudentPageLayout>
  );
}
