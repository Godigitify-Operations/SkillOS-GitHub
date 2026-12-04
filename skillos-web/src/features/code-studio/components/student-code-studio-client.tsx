"use client";

import { StudentPageLayout } from "@/components/layout/student-page-layout";
import { StudentProfileError } from "@/components/shared/student-profile-error";
import { CodeStudioPage, CodeStudioSkeleton } from "./code-studio-page";
import { ProfessionalCodeStudioView } from "./professional/professional-code-studio-view";
import { isUniversityStudentProfile, useOnboardingProfile } from "@/features/onboarding/data/queries";

/**
 * Dedicated Student Code Studio Shell:
 * Dynamically renders:
 * 1. University Code Studio (Figma #452:1252) for students linked to a university (isUniversityStudent === true)
 * 2. Working Professional Code Studio (Figma #452:895) for direct learners / working professionals (isUniversityStudent === false)
 */
export function StudentCodeStudioClient() {
  const { data: profile, isLoading, isError, isFetching, refetch } = useOnboardingProfile();

  if (isLoading || (profile === undefined && !isError)) {
    return (
      <StudentPageLayout>
        <CodeStudioSkeleton />
      </StudentPageLayout>
    );
  }

  if (isError) {
    return (
      <StudentPageLayout>
        <StudentProfileError onRetry={() => void refetch()} isRetrying={isFetching} />
      </StudentPageLayout>
    );
  }

  const isUniversityStudent = isUniversityStudentProfile(profile);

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
