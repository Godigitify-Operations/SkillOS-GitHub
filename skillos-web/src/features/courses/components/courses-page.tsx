"use client";

import { useState, useMemo, useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import type {
  CourseSummaryDto,
  UniversityCourseSummaryDto,
  UniversityCoursesQueryParams,
} from "@/services/courses-api";
import type { ListQueryParams } from "@/services/types/common-types";
import { getErrorMessage } from "@/services/errors";
import { useCourses, useEnrolledCourses, useUniversityCourses } from "../hooks/use-courses";
import { CoursesHeroBanner } from "./courses-hero-banner";
import { CourseModeSwitcher } from "./course-mode-switcher";
import { UniversityHeaderBanner } from "./university-header-banner";
import { SemesterFilterPills } from "./semester-filter-pills";
import { CourseSearchSortBar } from "./course-search-sort-bar";
import { CourseCard } from "./course-card";
import { RecommendedCoursesSection } from "./recommended-courses-section";
import { LearningProgressDashboardCard } from "./learning-progress-dashboard-card";
import { AcademicSemesterProgress } from "./academic-semester-progress";
import { BottomFeatureCards } from "./bottom-feature-cards";
import { ProfessionalCoursesHero } from "./professional/professional-courses-hero";
import { ProfessionalCoursesView } from "./professional/professional-courses-view";
import type { Course, CourseMode } from "../types/course";
import { BookOpen, SearchX } from "lucide-react";

const RECOMMENDED_COURSES_PARAMS: ListQueryParams = {
  page: 1,
  pageSize: 20,
  sortBy: "averageRating",
  sortDirection: "desc",
};

function normalizeCourseLevel(level: string): Course["level"] {
  const normalized = level.trim().toLowerCase();
  if (normalized === "beginner") return "Beginner";
  if (normalized === "advanced") return "Advanced";
  return "Intermediate";
}

function mapSummaryToCourse(dto: CourseSummaryDto, isEnrolled = false): Course {
  return {
    id: dto.id,
    slug: dto.slug,
    courseCode: dto.courseCode ?? undefined,
    title: dto.title,
    tagline: dto.subtitle,
    universityName: dto.instructorName || "SkillOS Tech Hub",
    semester: 0,
    rating: Number(dto.averageRating ?? 0),
    ratingsCount: `${dto.totalRatings.toLocaleString("en-US")} ratings`,
    totalHours: `${dto.totalHours} total hours`,
    lecturesCount: `${dto.totalLessons || dto.totalModules} lectures`,
    level: normalizeCourseLevel(dto.difficultyLevel),
    language: dto.language || "ENGLISH",
    thumbnailUrl: dto.thumbnailUrl ?? undefined,
    category: dto.category,
    isEnrolled,
  };
}

function mapUniversityCourseToCourse(
  dto: UniversityCourseSummaryDto,
  universityName: string,
  universityLogo: string | null,
  departmentName: string,
): Course {
  return {
    ...mapSummaryToCourse(dto),
    isUniversityCourse: true,
    universityName: universityName || dto.instructorName || "University",
    universityLogo: universityLogo ?? undefined,
    departmentName,
    courseCode: dto.courseCode,
    courseClassification: dto.courseClassification,
    credits: dto.credits,
    semester: dto.semester,
  };
}

interface CoursesPageProps {
  isUniversityStudent?: boolean;
}

/**
 * CoursesPage orchestrator matching Figma Node #338:5720 & Screenshot:
 * Integrates Hero Banner, Mode Switcher Tabs, University Degree Banner,
 * 8-semester filter pills, search & sort controls, and course cards grid.
 *
 * - University students see 3 tabs: University Courses, All Courses, My Courses.
 * - Global students see 2 tabs: All Courses, My Courses.
 * - "All Courses" renders the full ProfessionalCoursesView catalog.
 */
export function CoursesPage({ isUniversityStudent = true }: CoursesPageProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tabParam = searchParams.get("tab");
  const mode: CourseMode =
    tabParam === "all" || tabParam === "my" || (tabParam === "university" && isUniversityStudent)
      ? tabParam
      : isUniversityStudent
        ? "university"
        : "all";

  const setMode = useCallback(
    (nextMode: CourseMode) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("tab", nextMode);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("recommended");

  const debouncedSearch = useDebouncedValue(searchQuery.trim(), 300);

  const sortConfig = useMemo<Pick<ListQueryParams, "sortBy" | "sortDirection">>(() => {
    return sortBy === "rating"
      ? { sortBy: "averageRating", sortDirection: "desc" }
      : sortBy === "hours"
        ? { sortBy: "totalHours", sortDirection: "desc" }
        : sortBy === "alphabetical"
          ? { sortBy: "title", sortDirection: "asc" }
          : { sortBy: "createdAt", sortDirection: "desc" };
  }, [sortBy]);

  const universityQueryParams = useMemo<UniversityCoursesQueryParams>(() => {
    return {
      page: 1,
      pageSize: 50,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...sortConfig,
    };
  }, [debouncedSearch, sortConfig]);

  const {
    data: universityData,
    isLoading: isUniversityLoading,
    isError: isUniversityError,
    error: universityError,
  } = useUniversityCourses(universityQueryParams, isUniversityStudent && mode === "university");

  const {
    data: recommendedPaged,
    isLoading: isRecommendedLoading,
  } = useCourses(RECOMMENDED_COURSES_PARAMS, mode !== "all");

  const {
    data: enrolledDtos = [],
    isLoading: isEnrolledLoading,
  } = useEnrolledCourses(true);

  const enrolledCourseIds = useMemo(
    () => new Set(enrolledDtos.map((dto) => dto.id)),
    [enrolledDtos],
  );

  const enrolledCourses = useMemo(
    () => enrolledDtos.map((dto) => mapSummaryToCourse(dto, true)),
    [enrolledDtos],
  );

  const liveUniversityCourses = useMemo(
    () =>
      (universityData?.items?.items ?? []).map((item) =>
        mapUniversityCourseToCourse(
          item,
          universityData?.universityName ?? "",
          universityData?.universityLogoUrl ?? null,
          universityData?.programmeName ?? "",
        ),
      ),
    [universityData],
  );

  const recommendedCourses = useMemo(
    () =>
      (recommendedPaged?.items ?? [])
        .filter((dto) => !enrolledCourseIds.has(dto.id))
        .slice(0, 3)
        .map((dto) => mapSummaryToCourse(dto, false)),
    [recommendedPaged, enrolledCourseIds],
  );

  const handleExploreCourses = () => {
    const targetId = mode === "all" ? "all-courses-section" : "course-listings-section";
    const listings = document.getElementById(targetId);
    listings?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="flex w-full flex-col gap-6">
      {/* 1. Hero Banner */}
      <section aria-label="Student Portal Hero Banner">
        {mode === "university" ? (
          <CoursesHeroBanner onExplore={handleExploreCourses} />
        ) : (
          <ProfessionalCoursesHero />
        )}
      </section>

      {/* 2. Mode Switcher Tabs (#338:5895) */}
      <section aria-label="Course Category Selection">
        <CourseModeSwitcher
          mode={mode}
          onModeChange={setMode}
          isUniversityStudent={isUniversityStudent}
          universityLogoUrl={universityData?.universityLogoUrl ?? undefined}
        />
      </section>

      {mode === "all" ? (
        <section aria-label="All Courses Catalog" id="all-courses-section">
          <ProfessionalCoursesView showHero={false} />
        </section>
      ) : mode === "my" ? (
        <>
          <section aria-label="My Enrolled Courses" id="course-listings-section">
            {isEnrolledLoading ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-[464px] w-full max-w-[355px] animate-pulse rounded-[16px] border border-slate-200 bg-white/80"
                  />
                ))}
              </div>
            ) : enrolledCourses.length > 0 ? (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Showing <strong className="text-slate-800">{enrolledCourses.length}</strong>{" "}
                    enrolled {enrolledCourses.length === 1 ? "course" : "courses"}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {enrolledCourses.map((course) => (
                    <div key={course.id} className="flex justify-center">
                      <CourseCard course={course} />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex min-h-[280px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center">
                <div className="flex size-12 items-center justify-center rounded-full bg-blue-50 text-brand">
                  <BookOpen className="size-6" />
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900">
                  No enrolled courses yet
                </h3>
                <p className="mt-1 max-w-md text-xs text-slate-600">
                  Courses you enroll in will appear here so you can track your progress and pick up right where you left off.
                </p>
                <button
                  type="button"
                  onClick={() => setMode("all")}
                  className="mt-4 rounded-full bg-brand px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 cursor-pointer"
                >
                  Browse All Courses
                </button>
              </div>
            )}
          </section>

          {!isRecommendedLoading && !isEnrolledLoading && recommendedCourses.length > 0 && (
            <section aria-label="Recommended Courses">
              <RecommendedCoursesSection
                onViewAll={() => setMode("all")}
                courses={recommendedCourses}
              />
            </section>
          )}

          <section aria-label="Learning Progress Overview">
            <LearningProgressDashboardCard />
          </section>

          <section aria-label="Academic Resources and Important Deadlines">
            <BottomFeatureCards />
          </section>
        </>
      ) : (
        <>
          {/* 3. University Degree Banner (Shown in University Mode) (#338:5915) */}
          <section aria-label="Enrolled University and Degree Details">
            <UniversityHeaderBanner
              universityName={universityData?.universityName || "Your university"}
              degreeName={universityData?.programmeName || "Your programme"}
              logoUrl={universityData?.universityLogoUrl || "/courses/university-logo.png"}
              programmes={universityData?.programmes ?? []}
              selectedProgrammeId={universityData?.programmeId ?? undefined}
              onSelectProgramme={() => { }}
              isLoading={isUniversityLoading}
            />
          </section>

          {/* 4. Semester Filter Pills (Shown in University Mode) (#338:5923 - #338:5937) */}
          <section aria-label="Semester Selection">
            <SemesterFilterPills
              selectedSemester={universityData?.allowedSemester ?? 0}
              onSelectSemester={() => { }}
              allowedSemester={universityData?.allowedSemester ?? 0}
              configuredSemesters={universityData?.configuredSemesters}
              availableSemesters={universityData?.availableSemesters}
            />
          </section>

          {/* 5. Search & Sort Bar (#338:5939) */}
          <section aria-label="Course Search and Filters" id="course-listings-section">
            <CourseSearchSortBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              sortBy={sortBy}
              onSortChange={setSortBy}
            />
          </section>

          {/* 6. Results Counter */}
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing <strong className="text-slate-800">{liveUniversityCourses.length}</strong> courses
              {universityData ? ` for ${universityData.batchName} · Semester ${universityData.allowedSemester}` : ""}
            </span>
            <span className="font-medium text-blue-600">
              {universityData?.programmeName || "University"} Syllabus Aligned
            </span>
          </div>

          {/* 7. Courses Grid (#338:5956) */}
          <section aria-label="Course Listings">
            {isUniversityLoading ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-[464px] w-full max-w-[355px] animate-pulse rounded-[16px] border border-slate-200 bg-white/80"
                  />
                ))}
              </div>
            ) : isUniversityError ? (
              <div className="flex min-h-[220px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-red-200 bg-red-50/50 p-8 text-center">
                <h3 className="text-sm font-bold text-slate-800">
                  Unable to load university courses
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {getErrorMessage(universityError, "Please check your connection and try again.")}
                </p>
              </div>
            ) : liveUniversityCourses.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {liveUniversityCourses.map((course) => (
                  <div key={course.id} className="flex justify-center">
                    <CourseCard course={course} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/60 p-8 text-center">
                <div className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <SearchX className="size-6" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-800">No courses found</h3>
                <p className="mt-1 text-xs text-slate-500">
                  {searchQuery.trim()
                    ? `No courses match "${searchQuery}". Try another search term.`
                    : "No courses available for this selection yet."}
                </p>
                {searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="mt-4 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-100"
                  >
                    Clear Search
                  </button>
                )}
              </div>
            )}
          </section>

          {/* 8. Recommended For You (#338:6330 & #338:6231) */}
          {isRecommendedLoading || isEnrolledLoading ? (
            <section aria-label="Recommended Courses" className="flex w-full flex-col gap-4">
              <div className="flex flex-col gap-2">
                <div className="h-6 w-48 animate-pulse rounded-md bg-slate-200" />
                <div className="h-4 w-72 animate-pulse rounded-md bg-slate-200" />
              </div>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-[464px] w-full max-w-[355px] animate-pulse rounded-[16px] border border-slate-200 bg-white/80"
                  />
                ))}
              </div>
            </section>
          ) : recommendedCourses.length > 0 ? (
            <section aria-label="Recommended Courses">
              <RecommendedCoursesSection
                onViewAll={() => setMode("all")}
                courses={recommendedCourses}
              />
            </section>
          ) : null}

          {/* 9. Learning Progress Dashboard Card (#338:6342) */}
          <section aria-label="Learning Progress Overview">
            <LearningProgressDashboardCard />
          </section>

          {/* 10. Academic Programs and Current Semester Progress (#338:6425 & #338:6433) */}
          <section aria-label="Academic Degree Programs and Semester Progress">
            <AcademicSemesterProgress />
          </section>

          {/* 11. Bottom Feature Cards: Resources, AI Advisor, Deadlines (#338:6525) */}
          <section aria-label="Academic Resources and Important Deadlines">
            <BottomFeatureCards />
          </section>
        </>
      )}
    </div>
  );
}
