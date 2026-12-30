"use client";

import { useSyncExternalStore } from "react";
import { StudentProfileError } from "@/components/shared/student-profile-error";
import { CoursesPage } from "@/features/courses/components/courses-page";
import { isUniversityStudentProfile, useOnboardingProfile } from "@/features/onboarding/data/queries";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";

const noopSubscribe = () => () => {};

export function StudentCoursesSkeleton() {
  return (
    <SkeletonScreen label="Loading courses" className="font-fustat min-h-[calc(100vh-4rem)] bg-[#FAFAFA]">
      <div className="mx-auto max-w-[1320px] px-4 py-7 pb-14 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
          {/* Sidebar Skeleton */}
          <div className="flex w-full shrink-0 flex-col gap-2 lg:w-56 lg:flex-none">
            <Skeleton className="mb-3 h-6 w-20 rounded bg-[#EDF1F5]" />
            <div className="flex flex-row gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
              <Skeleton className="h-9 w-28 shrink-0 rounded-md bg-[#E6F4EF] lg:w-full" />
              <Skeleton className="h-9 w-28 shrink-0 rounded-md bg-[#EDF1F5] lg:w-full" />
            </div>
            <div className="mt-5">
              <Skeleton className="mb-2.5 h-5 w-16 rounded bg-[#EDF1F5]" />
              <div className="flex flex-row gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <Skeleton
                    key={idx}
                    className="h-9 w-28 shrink-0 rounded-md bg-[#EDF1F5] lg:w-full"
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right Content Skeleton */}
          <div className="min-w-0 flex-1">
            <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Skeleton className="h-5 w-20 rounded bg-[#EDF1F5]" />
              <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-end">
                <Skeleton className="h-9 w-full rounded-lg bg-[#EDF1F5] sm:max-w-xs" />
                <Skeleton className="h-9 w-44 shrink-0 rounded-lg bg-[#EDF1F5]" />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex h-[420px] flex-col overflow-hidden rounded-xl border border-[#E6EBF0] bg-white"
                >
                  <Skeleton className="h-[138px] w-full rounded-none bg-[#E6EBF0]/80" />
                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <Skeleton className="h-5 w-4/5 rounded bg-[#EDF1F5]" />
                    <Skeleton className="h-4 w-full rounded bg-[#EDF1F5]" />
                    <Skeleton className="h-3.5 w-2/3 rounded bg-[#EDF1F5]" />
                    <div className="flex gap-1.5 pt-1">
                      <Skeleton className="h-5 w-14 rounded bg-[#EDF1F5]" />
                      <Skeleton className="h-5 w-16 rounded bg-[#EDF1F5]" />
                    </div>
                    <div className="mt-auto space-y-2.5 border-t border-[#EDF1F5] pt-3.5">
                      <Skeleton className="h-6 w-24 rounded bg-[#EDF1F5]" />
                      <Skeleton className="h-10 w-full rounded-lg bg-[#E6F4EF]" />
                    </div>
                  </div>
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
 * Dedicated Student Courses Shell:
 * Renders the unified CoursesPage for all students, passing whether the learner
 * has a universityId so university students get 3 tabs (University / All / My)
 * and global students get 2 tabs (All / My).
 */
export function StudentCoursesClient() {
  const isClient = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const { data: profile, isLoading, isError, isFetching, refetch } = useOnboardingProfile();

  if (!isClient || isLoading || (profile === undefined && !isError)) {
    return <StudentCoursesSkeleton />;
  }

  if (isError) {
    return <StudentProfileError onRetry={() => void refetch()} isRetrying={isFetching} />;
  }

  const isUniversityStudent = isUniversityStudentProfile(profile);

  return <CoursesPage isUniversityStudent={isUniversityStudent} />;
}
