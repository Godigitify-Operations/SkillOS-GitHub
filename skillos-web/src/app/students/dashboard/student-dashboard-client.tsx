"use client";

import { StudentPageLayout } from "@/components/layout/student-page-layout";
import { ProfessionalDashboardView } from "@/features/dashboard/components/professional/professional-dashboard-view";
import { useOnboardingProfile } from "@/features/onboarding/data/queries";
import { useMyProfile } from "@/features/account/data/queries";
import { useSession } from "@/lib/auth/use-session";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { UniversityStudentDashboard } from "@/features/institute-students/components/university-student-dashboard";

function StudentDashboardSkeleton() {
  return (
    <SkeletonScreen label="Loading your student dashboard" className="flex flex-col gap-6 sm:gap-8 pb-12">
      {/* 1. Hero Greeting Banner Skeleton */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-5 w-32 rounded-full" />
            </div>
            <Skeleton className="h-8 w-64 rounded-lg sm:h-9 sm:w-80" />
            <Skeleton className="h-4 w-72 rounded-md sm:w-96" />
          </div>
          <div className="flex items-center gap-4">
            <Skeleton className="size-20 rounded-full" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-28 rounded" />
              <Skeleton className="h-6 w-16 rounded" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main 2-Column Content Area */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Column (8 cols) */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Today's Focus Card Skeleton */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <Skeleton className="h-6 w-36 rounded-md" />
              <Skeleton className="h-4 w-20 rounded" />
            </div>
            <div className="mt-4 flex flex-col gap-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex h-16 items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 p-3.5"
                >
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-8 rounded-lg" />
                    <div className="flex flex-col gap-1.5">
                      <Skeleton className="h-4 w-44 rounded" />
                      <Skeleton className="h-3 w-28 rounded" />
                    </div>
                  </div>
                  <Skeleton className="h-8 w-20 rounded-lg" />
                </div>
              ))}
            </div>
          </div>

          {/* Skill Radar & Growth Card Skeleton */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <Skeleton className="h-6 w-48 rounded-md" />
            <Skeleton className="mt-2 h-4 w-64 rounded" />
            <div className="mt-6 flex h-64 items-center justify-center">
              <Skeleton className="size-52 rounded-full" />
            </div>
          </div>
        </div>

        {/* Right Column (4 cols) */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          {/* AI Coach Card Skeleton */}
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-6 shadow-xs">
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-xl" />
              <div className="flex flex-col gap-1">
                <Skeleton className="h-4 w-28 rounded" />
                <Skeleton className="h-3 w-36 rounded" />
              </div>
            </div>
            <Skeleton className="mt-4 h-16 w-full rounded-xl" />
          </div>

          {/* Practice Streak Card Skeleton */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-32 rounded" />
              <Skeleton className="h-6 w-12 rounded-full" />
            </div>
            <div className="mt-4 grid grid-cols-7 gap-2">
              {Array.from({ length: 7 }).map((_, idx) => (
                <Skeleton key={idx} className="h-10 rounded-lg" />
              ))}
            </div>
          </div>

          {/* Leaderboard Card Skeleton */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <Skeleton className="h-5 w-28 rounded" />
            <div className="mt-4 flex flex-col gap-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <Skeleton className="size-8 rounded-full" />
                  <Skeleton className="h-4 flex-1 rounded" />
                  <Skeleton className="h-4 w-12 rounded" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}

/**
 * Dedicated Dashboard Shell:
 * Dynamically switches between:
 * 1. University Student Dashboard: for students enrolled/invited via university (learner.UniversityId != null)
 * 2. Working Professional Dashboard: for direct sign-ups / self-paced learners (learner.UniversityId == null)
 */
export function StudentDashboardClient() {
  const { user, isPending } = useSession();
  const { data: profile, isLoading: isProfileLoading } = useOnboardingProfile();
  const { data: myProfile, isLoading: isMyProfileLoading } = useMyProfile();

  const isLoading = isPending || isProfileLoading || isMyProfileLoading;
  const isUniversityStudent = Boolean(profile?.universityId);

  const learnerName =
    myProfile?.fullName?.trim() ||
    (user?.userName && !user.userName.includes("@") ? user.userName : null) ||
    (myProfile?.userName && !myProfile.userName.includes("@") ? myProfile.userName : null) ||
    myProfile?.email ||
    user?.userName ||
    "Learner";

  return (
    <StudentPageLayout>
      {isLoading ? (
        <StudentDashboardSkeleton />
      ) : isUniversityStudent ? (
        /* University Student Dashboard */
        <UniversityStudentDashboard profile={profile} userName={learnerName} />
      ) : (        /* Working Professional Dashboard (Aditya Figma Design) */
        <ProfessionalDashboardView
          learnerName={learnerName}
          initialCareerGoal={profile?.targetRole}
          selectedRoles={profile?.targetRoles}
        />
      )}
    </StudentPageLayout>
  );
}
