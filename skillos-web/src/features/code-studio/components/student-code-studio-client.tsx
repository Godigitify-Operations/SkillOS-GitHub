"use client";

import { useQuery } from "@tanstack/react-query";
import { StudentPageLayout } from "@/components/layout/student-page-layout";
import { CodeStudioPage } from "./code-studio-page";
import { ProfessionalCodeStudioView } from "./professional/professional-code-studio-view";
import { getOnboardingProfile } from "@/services/app-onboarding-api";

/**
 * Dedicated Student Code Studio Shell:
 * Dynamically renders:
 * 1. University Code Studio (Figma #452:1252) for students with an institution (hasInstitution === true)
 * 2. Working Professional Code Studio (Figma #452:895) for direct learners / working professionals (hasInstitution === false)
 */
export function StudentCodeStudioClient() {
  const { data: profile, isLoading } = useQuery({
    queryKey: ["learner", "profile-summary"],
    queryFn: () => getOnboardingProfile(),
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <StudentPageLayout>
        <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="size-6 animate-spin rounded-full border-2 border-slate-300 border-t-portal-theme-blue" />
        </div>
      </StudentPageLayout>
    );
  }

  const hasInstitution = Boolean(
    profile?.institution && profile.institution.trim().length > 0
  );

  return (
    <StudentPageLayout>
      {hasInstitution ? (
        <CodeStudioPage />
      ) : (
        <ProfessionalCodeStudioView key="professional-code-studio-v2" />
      )}
    </StudentPageLayout>
  );
}
