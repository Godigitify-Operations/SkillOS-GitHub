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
      <div className="mx-auto max-w-[1320px] px-4 py-7 sm:px-6 pb-14">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
          {/* Sidebar Skeleton */}
          <div className="flex w-full shrink-0 flex-col gap-2 lg:w-56 lg:flex-none">
            <Skeleton className="mb-4 h-6 w-20 rounded bg-[#EDF1F5]" />
            <Skeleton className="h-9 w-full rounded-md bg-[#E6F4EF]" />
            <Skeleton className="h-9 w-full rounded-md bg-[#EDF1F5]" />
            <Skeleton className="mt-5 mb-1 h-5 w-16 rounded bg-[#EDF1F5]" />
            <Skeleton className="h-8 w-full rounded-md bg-[#EDF1F5]" />
            <Skeleton className="h-8 w-full rounded-md bg-[#EDF1F5]" />
            <Skeleton className="h-8 w-full rounded-md bg-[#EDF1F5]" />
            <Skeleton className="h-8 w-full rounded-md bg-[#EDF1F5]" />
          </div>

          {/* Right Content Skeleton */}
          <div className="min-w-0 flex-1">
            <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Skeleton className="h-5 w-20 rounded bg-[#EDF1F5]" />
              <div className="flex items-center gap-2.5">
                <Skeleton className="h-9 w-56 rounded-lg bg-[#EDF1F5]" />
                <Skeleton className="h-9 w-40 rounded-lg bg-[#EDF1F5]" />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex h-[270px] flex-col rounded-lg border border-[#E6EBF0] bg-white p-4"
                >
                  <div className="flex items-start justify-between">
                    <Skeleton className="size-12 rounded-lg bg-[#E6F4EF]" />
                    <Skeleton className="size-7 rounded-full bg-[#EDF1F5]" />
                  </div>
                  <Skeleton className="mt-3 h-5 w-4/5 rounded bg-[#EDF1F5]" />
                  <Skeleton className="mt-2 h-3.5 w-full rounded bg-[#EDF1F5]" />
                  <Skeleton className="mt-1.5 h-3.5 w-2/3 rounded bg-[#EDF1F5]" />
                  <Skeleton className="mt-3 h-5 w-20 rounded bg-[#EDF1F5]" />
                  <div className="mt-auto flex items-center justify-between border-t border-[#EDF1F5] pt-3">
                    <Skeleton className="h-3.5 w-12 rounded bg-[#EDF1F5]" />
                    <div className="flex gap-1.5">
                      <Skeleton className="size-7 rounded-md bg-[#EDF1F5]" />
                      <Skeleton className="size-7 rounded-md bg-[#EDF1F5]" />
                      <Skeleton className="size-7 rounded-md bg-[#EDF1F5]" />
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
