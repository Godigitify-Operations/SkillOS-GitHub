"use client";

import { useQuery } from "@tanstack/react-query";
import { StudentPageLayout } from "@/components/layout/student-page-layout";
import { ProfessionalDashboardView } from "@/features/dashboard/components/professional/professional-dashboard-view";
import { getOnboardingProfile } from "@/services/app-onboarding-api";
import { useMyProfile } from "@/features/account/data/queries";
import { useSession } from "@/lib/auth/use-session";

/**
 * Intelligent Student Dashboard Shell:
 * Dynamically differentiates between:
 * 1. University Students (institutionId != null) -> "No Dashboard!" default placeholder
 * 2. Working Professionals / Direct Learners (institutionId == null) -> Career Readiness, Skill Graph, AI Coach & Practice Arena View
 */
export function StudentDashboardClient() {
  const { data: userProfile } = useMyProfile();
  const { user: sessionUser } = useSession();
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

  // An institutional learner has an assigned institution in tbl_learners
  const hasInstitution = Boolean(profile?.institution && profile.institution.trim().length > 0);

  // Derive learner display name from backend user profile or authenticated session
  const fullName =
    userProfile?.fullName?.trim() ||
    (userProfile?.userName && !userProfile.userName.includes("@") ? userProfile.userName : null) ||
    (sessionUser?.userName && !sessionUser.userName.includes("@") ? sessionUser.userName : null) ||
    userProfile?.email?.split("@")[0] ||
    sessionUser?.userName?.split("@")[0] ||
    "";

  const rawFirst = fullName.split(" ")[0];
  const firstName =
    rawFirst && rawFirst.length > 0
      ? rawFirst === rawFirst.toUpperCase()
        ? rawFirst.charAt(0).toUpperCase() + rawFirst.slice(1).toLowerCase()
        : rawFirst
      : "Learner";

  // Extract ONLY career goals selected during onboarding
  const selectedRoles: string[] = [];
  if (profile?.targetRoles && Array.isArray(profile.targetRoles) && profile.targetRoles.length > 0) {
    selectedRoles.push(...profile.targetRoles);
  } else if (profile?.targetRole) {
    const parts = profile.targetRole
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean);
    selectedRoles.push(...parts);
  }

  return (
    <StudentPageLayout>
      {hasInstitution ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500 shadow-xs">
          No Dashboard!
        </div>
      ) : (
        <ProfessionalDashboardView
          learnerName={firstName}
          initialCareerGoal={profile?.targetRole || undefined}
          selectedRoles={selectedRoles}
        />
      )}
    </StudentPageLayout>
  );
}
