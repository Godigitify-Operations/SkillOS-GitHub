"use client";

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
    return <CodeStudioSkeleton />;
  }

  if (isError) {
    return <StudentProfileError onRetry={() => void refetch()} isRetrying={isFetching} />;
  }

  const isUniversityStudent = isUniversityStudentProfile(profile);

  return isUniversityStudent ? (
    <CodeStudioPage />
  ) : (
    <ProfessionalCodeStudioView key="professional-code-studio-v2" />
  );
}
