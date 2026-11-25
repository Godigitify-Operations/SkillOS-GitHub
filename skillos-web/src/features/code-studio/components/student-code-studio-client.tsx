"use client";

import { StudentPageLayout } from "@/components/layout/student-page-layout";
import { CodeStudioPage, CodeStudioSkeleton } from "./code-studio-page";
import { ProfessionalCodeStudioView } from "./professional/professional-code-studio-view";
import { useOnboardingProfile } from "@/features/onboarding/data/queries";

/**
 * Dedicated Student Code Studio Shell:
 * Dynamically renders:
 * 1. University Code Studio (Figma #452:1252) for students with an institution (hasInstitution === true)
 * 2. Working Professional Code Studio (Figma #452:895) for direct learners / working professionals (hasInstitution === false)
 */
export function StudentCodeStudioClient() {
  const { data: profile, isLoading } = useOnboardingProfile();

  if (isLoading) {
    return (
      <StudentPageLayout>
        <CodeStudioSkeleton />
      </StudentPageLayout>
    );
  }

  const isUniversityStudent = Boolean(
    profile?.universityId || (profile?.institution && profile.institution.trim().length > 0)
  );

  return (
    <StudentPageLayout>
      {isUniversityStudent ? (
        <CodeStudioPage />
      ) : (
        <ProfessionalCodeStudioView key="professional-code-studio-v2" />
      )}
    </StudentPageLayout>
  );
}
