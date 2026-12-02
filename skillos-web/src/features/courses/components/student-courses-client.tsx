"use client";

import { StudentPageLayout } from "@/components/layout/student-page-layout";
import { StudentProfileError } from "@/components/shared/student-profile-error";
import { CoursesPage } from "@/features/courses/components/courses-page";
import { ProfessionalCoursesView } from "@/features/courses/components/professional/professional-courses-view";
import { isUniversityStudentProfile, useOnboardingProfile } from "@/features/onboarding/data/queries";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";

export function StudentCoursesSkeleton() {
  return (
    <SkeletonScreen label="Loading courses" className="space-y-8">
      {/* Hero Banner Skeleton */}
      <Skeleton className="h-[280px] w-full rounded-[24px] sm:h-[320px]" />

      {/* Filter / Search Bar Skeleton */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-11 w-full rounded-2xl sm:w-80" />
        <Skeleton className="h-11 w-full rounded-2xl sm:w-48" />
      </div>

      {/* Course Cards Grid Skeleton */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="flex flex-col gap-3 rounded-[20px] border border-slate-200 bg-white p-4 shadow-xs"
          >
            <Skeleton className="h-[180px] w-full rounded-xl" />
            <div className="space-y-2 pt-2">
              <Skeleton className="h-4 w-24 rounded" />
              <Skeleton className="h-5 w-3/4 rounded-md" />
              <Skeleton className="h-4 w-1/2 rounded" />
            </div>
            <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
              <Skeleton className="h-4 w-20 rounded" />
              <Skeleton className="h-8 w-24 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonScreen>
  );
}

/**
 * Dedicated Student Courses Shell:
 * Dynamically renders:
 * 1. University Courses (Figma #338:5720) for students with a universityId (isUniversityStudent === true)
 * 2. Working Professional Courses (Figma #314:4411) for direct learners / working professionals (isUniversityStudent === false)
 */
export function StudentCoursesClient() {
  const { data: profile, isLoading, isError, isFetching, refetch } = useOnboardingProfile();

  if (isLoading || (profile === undefined && !isError)) {
    return (
      <StudentPageLayout>
        <StudentCoursesSkeleton />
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
      {isUniversityStudent ? <CoursesPage /> : <ProfessionalCoursesView />}
    </StudentPageLayout>
  );
}
