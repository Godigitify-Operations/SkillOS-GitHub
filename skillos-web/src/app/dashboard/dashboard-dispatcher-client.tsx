"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { StudentPageLayout } from "@/components/layout/student-page-layout";
import { StudentProfileError } from "@/components/shared/student-profile-error";
import { ProfessionalDashboardView } from "@/features/dashboard/components/professional/professional-dashboard-view";
import { isUniversityStudentProfile, useOnboardingProfile } from "@/features/onboarding/data/queries";
import { useMyProfile } from "@/features/account/data/queries";
import { useSession } from "@/lib/auth/use-session";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { UniversityStudentDashboard } from "@/features/institute-students/components/university-student-dashboard";
import { MenuType } from "@/services/types/enums";
import { ADMIN_PATH, INSTITUTE_COURSES_PATH, ONBOARDING_PATH } from "@/lib/routes";

function DashboardSkeleton() {
  return (
    <SkeletonScreen label="Loading your dashboard" className="flex flex-col gap-6 sm:gap-8 pb-12">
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
 * Canonical Dashboard Dispatcher:
 *
 * Uses the signed-in user's effective permissions and onboarding profile to select
 * the appropriate screen:
 * 1. Platform Admin: dispatches to Admin Console (/admin)
 * 2. Institute Admin / Staff: dispatches to Institute Courses (/institute-admin/courses)
 * 3. Incomplete Learner Onboarding: resumes at /onboarding
 * 4. University Student: renders UniversityStudentDashboard
 * 5. Working Professional: renders ProfessionalDashboardView
 */
export function DashboardDispatcherClient() {
  const router = useRouter();
  const { user, navigation, canSeeMenu, isPending } = useSession();

  // 1. Role & Permission Discovery from effective permissions
  const isAdmin = canSeeMenu(MenuType.AdminDashboard);
  const consoleRoute = navigation.console
    .flatMap((group) => group.rows)
    .find((row) => row.route)?.route;
  const isInstituteUser =
    !isAdmin && (canSeeMenu(MenuType.InstituteCourses) || canSeeMenu(MenuType.InstituteDashboard) || Boolean(consoleRoute));

  const isLearner = !isPending && !isAdmin && !isInstituteUser;
  const {
    data: profile,
    isLoading: isProfileLoading,
    isError: isProfileError,
    isFetching: isProfileFetching,
    refetch: refetchProfile,
  } = useOnboardingProfile({ enabled: isLearner });
  const { data: myProfile, isLoading: isMyProfileLoading } = useMyProfile({ enabled: isLearner });

  const isWaitingForProfile = isLearner && (isProfileLoading || (profile === undefined && !isProfileError));
  const isUniversityStudent = isUniversityStudentProfile(profile);
  const shouldResumeOnboarding =
    isLearner &&
    !isWaitingForProfile &&
    !isProfileError &&
    !isUniversityStudent &&
    Boolean(profile) &&
    !profile!.isComplete;

  const isLoading = isPending || isWaitingForProfile || isMyProfileLoading;

  // 2. Dispatcher redirects for Admin, Institute consoles, and incomplete self-registered learners
  useEffect(() => {
    if (isLoading) return;

    if (isAdmin) {
      router.replace(ADMIN_PATH);
      return;
    }

    if (isInstituteUser) {
      router.replace(consoleRoute || INSTITUTE_COURSES_PATH);
      return;
    }

    if (shouldResumeOnboarding) {
      router.replace(ONBOARDING_PATH);
    }
  }, [isLoading, isAdmin, isInstituteUser, consoleRoute, shouldResumeOnboarding, router]);

  // While loading or performing role/onboarding dispatch, show the layout skeleton
  if (isLoading || isAdmin || isInstituteUser || shouldResumeOnboarding) {
    return (
      <StudentPageLayout>
        <DashboardSkeleton />
      </StudentPageLayout>
    );
  }

  if (isProfileError) {
    return (
      <StudentPageLayout>
        <StudentProfileError onRetry={() => void refetchProfile()} isRetrying={isProfileFetching} />
      </StudentPageLayout>
    );
  }

  // 3. Learner View Resolution
  const learnerName =
    myProfile?.fullName?.trim() ||
    (user?.userName && !user.userName.includes("@") ? user.userName : null) ||
    (myProfile?.userName && !myProfile.userName.includes("@") ? myProfile.userName : null) ||
    myProfile?.email ||
    user?.userName ||
    "Learner";

  return (
    <StudentPageLayout>
      {isUniversityStudent ? (
        /* University Student Dashboard */
        <UniversityStudentDashboard profile={profile} userName={learnerName} />
      ) : (
        /* Working Professional Dashboard */
        <ProfessionalDashboardView
          learnerName={learnerName}
          initialCareerGoal={profile?.targetRole}
          selectedRoles={profile?.targetRoles}
        />
      )}
    </StudentPageLayout>
  );
}
