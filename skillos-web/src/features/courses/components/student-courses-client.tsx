"use client";

import { useQuery } from "@tanstack/react-query";
import { StudentPageLayout } from "@/components/layout/student-page-layout";
import { CoursesPage } from "@/features/courses/components/courses-page";
import { ProfessionalCoursesView } from "@/features/courses/components/professional/professional-courses-view";
import { getOnboardingProfile } from "@/services/app-onboarding-api";

/**
 * Dedicated Student Courses Shell:
 * Dynamically renders:
 * 1. University Courses (Figma #338:5720) for students associated with an institution (hasInstitution === true)
 * 2. Working Professional Courses (Figma #314:4411) for direct learners / working professionals (hasInstitution === false)
 */
export function StudentCoursesClient() {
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
      {hasInstitution ? <CoursesPage /> : <ProfessionalCoursesView />}
    </StudentPageLayout>
  );
}
