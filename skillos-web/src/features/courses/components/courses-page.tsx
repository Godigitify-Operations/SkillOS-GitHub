"use client";

import { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowUpDown,
  BookOpen,
  Check,
  Search,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FaJava } from "react-icons/fa6";
import {
  SiKalilinux,
  SiKubernetes,
  SiLangchain,
  SiPandas,
  SiPython,
  SiReact,
  SiRedis,
} from "react-icons/si";
import type { ComponentType } from "react";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { COURSES_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type {
  CourseSummaryDto,
  UniversityCourseSummaryDto,
  UniversityCoursesQueryParams,
} from "@/services/courses-api";
import type { ListQueryParams } from "@/services/types/common-types";
import { getErrorMessage } from "@/services/errors";
import {
  useCourses,
  useEnrolledCourses,
  useLearningProgressSummary,
  useUniversityCourses,
} from "../hooks/use-courses";
import { CatalogCourseCard } from "./catalog-course-card";
import type { Course, CourseMode } from "../types/course";

const ALL_COURSES_PARAMS: ListQueryParams = {
  page: 1,
  pageSize: 50,
  sortBy: "createdAt",
  sortDirection: "desc",
};

type LevelFilter = "all" | "Beginner" | "Intermediate" | "Advanced";
type SortOption = "recommended" | "rating" | "hours" | "alphabetical" | "price_asc";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "rating", label: "Highest rated" },
  { value: "hours", label: "Most hours" },
  { value: "alphabetical", label: "A-Z" },
  { value: "price_asc", label: "Price: Low to high" },
];

function getBannerLogo(
  course: Course,
): { Icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>; color: string } {
  const haystack = `${course.title} ${course.category}`.toLowerCase();
  if (haystack.includes("generative ai") || haystack.includes("llm") || haystack.includes("ai")) {
    return { Icon: SiLangchain, color: "#6EE7B7" };
  }
  if (haystack.includes("pyspark") || haystack.includes("spark") || haystack.includes("data science")) {
    return { Icon: SiPandas, color: "#C4B5FD" };
  }
  if (haystack.includes("devops") || haystack.includes("cloud") || haystack.includes("kubernetes")) {
    return { Icon: SiKubernetes, color: "#93C5FD" };
  }
  if (haystack.includes("security") || haystack.includes("pentest") || haystack.includes("cyber")) {
    return { Icon: SiKalilinux, color: "#7DD3FC" };
  }
  if (haystack.includes("system design") || haystack.includes("distributed")) {
    return { Icon: SiRedis, color: "#FCA5A5" };
  }
  if (haystack.includes("python")) return { Icon: SiPython, color: "#FFD45C" };
  if (haystack.includes("java") && !haystack.includes("javascript")) {
    return { Icon: FaJava, color: "#FDBA74" };
  }
  return { Icon: SiReact, color: "#61DAFB" };
}

function normalizeCourseLevel(level: string): Course["level"] {
  const normalized = level.trim().toLowerCase();
  if (normalized === "beginner") return "Beginner";
  if (normalized === "advanced") return "Advanced";
  return "Intermediate";
}

function mapSummaryToCourse(dto: CourseSummaryDto, isEnrolled = false): Course {
  const lessonCount = dto.totalLessons || dto.totalModules;
  return {
    id: dto.id,
    slug: dto.slug,
    courseCode: dto.courseCode ?? undefined,
    title: dto.title,
    tagline: dto.subtitle,
    universityName: dto.instructorName || "SkillOS Tech Hub",
    semester: 0,
    rating: Number(dto.averageRating ?? 0),
    ratingsCount: `${dto.totalRatings.toLocaleString("en-IN")} ratings`,
    totalRatings: dto.totalRatings,
    totalHours: `${dto.totalHours} hours`,
    lecturesCount: `${lessonCount} ${lessonCount === 1 ? "lecture" : "lectures"}`,
    level: normalizeCourseLevel(dto.difficultyLevel),
    language: dto.language || "ENGLISH",
    thumbnailUrl: dto.thumbnailUrl ?? undefined,
    category: dto.category,
    isEnrolled,
    basePrice: dto.basePrice,
    discountedPrice: dto.discountedPrice,
    totalLearners: dto.totalLearners,
  };
}

function mapUniversityCourseToCourse(
  dto: UniversityCourseSummaryDto,
  universityName: string,
  universityLogo: string | null,
  departmentName: string,
  isEnrolled: boolean,
): Course {
  return {
    ...mapSummaryToCourse(dto, isEnrolled),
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

function parseHours(label: string): number {
  const match = label.match(/[\d.]+/);
  return match ? Number(match[0]) : 0;
}

interface TopicOption {
  label: string;
  Icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  color: string;
}

const TOPIC_OPTIONS: TopicOption[] = [
  { label: "Python", Icon: SiPython, color: "#3776AB" },
  { label: "Java", Icon: FaJava, color: "#E76F00" },
  { label: "AI & LLM", Icon: SiLangchain, color: "#1C3C3C" },
  { label: "Cyber Security", Icon: SiKalilinux, color: "#268BEE" },
  { label: "Data Science", Icon: SiPandas, color: "#150458" },
  { label: "Cloud & DevOps", Icon: SiKubernetes, color: "#326CE5" },
  { label: "Full Stack", Icon: SiReact, color: "#0EA5E9" },
  { label: "System Design", Icon: SiRedis, color: "#DC382D" },
];

function matchesCategory(course: Course, selectedCategory: string): boolean {
  if (selectedCategory === "all") return true;
  const target = selectedCategory.toLowerCase();
  const hay = `${course.category} ${course.title} ${course.tagline}`.toLowerCase();

  if (target === "ai & llm") {
    return hay.includes("ai") || hay.includes("llm") || hay.includes("generative");
  }
  if (target === "cloud & devops") {
    return hay.includes("cloud") || hay.includes("devops") || hay.includes("kubernetes");
  }
  if (target === "full stack") {
    return hay.includes("full stack") || hay.includes("full-stack") || hay.includes("next.js") || hay.includes("react");
  }
  if (target === "cyber security") {
    return hay.includes("security") || hay.includes("pentest") || hay.includes("cyber");
  }
  if (target === "data science") {
    return hay.includes("data") || hay.includes("pyspark") || hay.includes("analytics");
  }
  return hay.includes(target);
}

function filterAndSortCourses(
  courses: Course[],
  levelFilter: LevelFilter,
  categoryFilter: string,
  sortBy: SortOption,
  searchQuery: string,
): Course[] {
  const query = searchQuery.trim().toLowerCase();
  const filtered = courses.filter((course) => {
    if (levelFilter !== "all" && course.level !== levelFilter) return false;
    if (!matchesCategory(course, categoryFilter)) return false;
    if (query) {
      const hay = `${course.title} ${course.tagline} ${course.category} ${course.courseCode ?? ""}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (sortBy === "rating") {
    sorted.sort((a, b) => b.rating - a.rating);
  } else if (sortBy === "hours") {
    sorted.sort((a, b) => parseHours(b.totalHours) - parseHours(a.totalHours));
  } else if (sortBy === "alphabetical") {
    sorted.sort((a, b) => a.title.localeCompare(b.title));
  } else if (sortBy === "price_asc") {
    sorted.sort(
      (a, b) =>
        (a.discountedPrice ?? a.basePrice ?? 0) -
        (b.discountedPrice ?? b.basePrice ?? 0),
    );
  }
  return sorted;
}

interface CoursesPageProps {
  isUniversityStudent?: boolean;
}

/**
 * CoursesPage redesigned with SkillOS emerald palette and Fustat font:
 * - Top underline tabs: All courses / My courses (plus University courses for university students)
 * - Dark emerald Resume Banner when learner has enrolled courses
 * - Left Level filter sidebar + Right Sort toolbar & 4-column code-preview course cards grid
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

  const initialSearchQuery = searchParams.get("q") ?? "";
  const [searchQuery, setSearchQuery] = useState<string>(initialSearchQuery);
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("recommended");

  const debouncedSearch = useDebouncedValue(searchQuery.trim(), 300);

  const universityQueryParams = useMemo<UniversityCoursesQueryParams>(() => {
    const sortConfig: Pick<ListQueryParams, "sortBy" | "sortDirection"> =
      sortBy === "rating"
        ? { sortBy: "averageRating", sortDirection: "desc" }
        : sortBy === "hours"
          ? { sortBy: "totalHours", sortDirection: "desc" }
          : sortBy === "alphabetical"
            ? { sortBy: "title", sortDirection: "asc" }
            : { sortBy: "createdAt", sortDirection: "desc" };

    return {
      page: 1,
      pageSize: 50,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...sortConfig,
    };
  }, [debouncedSearch, sortBy]);

  const {
    data: allCoursesPaged,
    isLoading: isAllLoading,
    isError: isAllError,
    error: allError,
  } = useCourses(ALL_COURSES_PARAMS, mode === "all");

  const {
    data: universityData,
    isLoading: isUniversityLoading,
    isError: isUniversityError,
    error: universityError,
  } = useUniversityCourses(universityQueryParams, isUniversityStudent && mode === "university");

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

  const allCourses = useMemo(
    () =>
      (allCoursesPaged?.items ?? []).map((dto) =>
        mapSummaryToCourse(dto, enrolledCourseIds.has(dto.id)),
      ),
    [allCoursesPaged, enrolledCourseIds],
  );

  const liveUniversityCourses = useMemo(
    () =>
      (universityData?.items?.items ?? []).map((item) =>
        mapUniversityCourseToCourse(
          item,
          universityData?.universityName ?? "",
          universityData?.universityLogoUrl ?? null,
          universityData?.programmeName ?? "",
          enrolledCourseIds.has(item.id),
        ),
      ),
    [universityData, enrolledCourseIds],
  );

  const activeCourses =
    mode === "all"
      ? allCourses
      : mode === "my"
        ? enrolledCourses
        : liveUniversityCourses;

  const isLoading =
    mode === "all"
      ? isAllLoading
      : mode === "my"
        ? isEnrolledLoading
        : isUniversityLoading;

  const isError =
    mode === "all" ? isAllError : mode === "university" ? isUniversityError : false;
  const activeError =
    mode === "all" ? allError : mode === "university" ? universityError : null;

  const { data: learningProgress } = useLearningProgressSummary();
  const resumeProgressPercent = Math.min(
    100,
    Math.max(0, Math.round(learningProgress?.progressPercent ?? 0)),
  );

  const visibleCourses = useMemo(
    () => filterAndSortCourses(activeCourses, levelFilter, categoryFilter, sortBy, debouncedSearch),
    [activeCourses, levelFilter, categoryFilter, sortBy, debouncedSearch],
  );

  const returningCourse = enrolledCourses[0] ?? null;
  const recommendedFirstCourse = useMemo(
    () =>
      allCourses.find((c) => c.level === "Beginner") ??
      allCourses[0] ??
      activeCourses[0] ??
      null,
    [allCourses, activeCourses],
  );
  const bannerCourse = returningCourse ?? recommendedFirstCourse;
  const bannerHref = bannerCourse?.slug
    ? `${COURSES_PATH}/${encodeURIComponent(bannerCourse.slug)}`
    : null;

  const tabs: { id: CourseMode; label: string }[] = isUniversityStudent
    ? [
      { id: "university", label: "University courses" },
      { id: "all", label: "SkillOS courses" },
      { id: "my", label: "My courses" },
    ]
    : [
      { id: "all", label: "SkillOS courses" },
      { id: "my", label: "My courses" },
    ];

  return (
    <div className="font-fustat min-h-[calc(100vh-4rem)] w-full bg-[#FAFAFA] text-[#1C2421]">
      {/* Main Content */}
      <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-7 px-4 py-7 sm:px-6 pb-14">
        {/* Top Banner: Returning Learner vs New Learner */}
        {bannerCourse && (
          <section
            aria-label={returningCourse ? "Continue where you left off" : "Recommended first course"}
            className="relative flex flex-col gap-6 overflow-hidden rounded-lg px-6 py-8 text-white shadow-[0_10px_28px_-14px_rgba(10,74,58,0.45)] sm:flex-row sm:items-end sm:justify-between sm:px-9 sm:py-10"
            style={{
              background:
                "linear-gradient(125deg, #141C19 0%, #0A4A3A 55%, #0F7A5F 100%)",
            }}
          >
            {/* Decorative Varied Mosaic Grid */}
            <div
              className="pointer-events-none absolute -top-20 right-16 size-72 rounded-full bg-[#34D399]/18 blur-3xl"
              aria-hidden="true"
            />
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 1280 220"
              preserveAspectRatio="xMidYMid slice"
              fill="none"
              aria-hidden="true"
              style={{
                maskImage:
                  "linear-gradient(to right, rgba(0,0,0,0.28) 0%, transparent 18%, transparent 52%, rgba(0,0,0,0.95) 88%)",
                WebkitMaskImage:
                  "linear-gradient(to right, rgba(0,0,0,0.28) 0%, transparent 18%, transparent 52%, rgba(0,0,0,0.95) 88%)",
              }}
            >
              {Array.from({ length: 6 }).map((_, row) =>
                Array.from({ length: 34 }).map((__, col) => {
                  const seed = (row * 17 + col * 31) % 19;
                  const fill =
                    seed === 0 || seed === 7
                      ? "rgba(255, 212, 92, 0.24)"
                      : seed === 2 || seed === 11
                        ? "rgba(52, 211, 153, 0.22)"
                        : seed === 4 || seed === 9 || seed === 15
                          ? "rgba(255, 255, 255, 0.12)"
                          : seed === 6 || seed === 13
                            ? "rgba(15, 122, 95, 0.35)"
                            : "transparent";
                  return (
                    <rect
                      key={`${row}-${col}`}
                      x={col * 38}
                      y={row * 38 - 4}
                      width="32"
                      height="32"
                      rx="5"
                      fill={fill}
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="1"
                    />
                  );
                }),
              )}
            </svg>

            <div className="relative z-10 max-w-2xl min-w-0 flex-1">
              <p className="text-[12.5px] font-medium text-[#CFE8DE]">
                {returningCourse ? "Continue where you left off" : "Recommended first course"}
              </p>
              <h2 className="mt-1.5 flex items-center gap-3.5 text-[22px] leading-snug font-bold tracking-[-0.015em] text-white sm:text-[26px]">
                {(() => {
                  const { Icon: BannerIcon } = getBannerLogo(bannerCourse);
                  return (
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white backdrop-blur-sm">
                      <BannerIcon className="size-6" aria-hidden={true} />
                    </span>
                  );
                })()}
                <span className="truncate">{bannerCourse.title}</span>
              </h2>

              {returningCourse ? (
                <>
                  <p className="mt-1.5 truncate text-[14px] text-white/80">
                    {bannerCourse.category} · {bannerCourse.level}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <div className="h-1.5 w-48 overflow-hidden rounded-full bg-white/20 sm:w-64">
                      <div
                        className="h-full rounded-full bg-[#FFD45C] transition-all duration-300"
                        style={{
                          width: `${resumeProgressPercent > 0 ? resumeProgressPercent : 2}%`,
                        }}
                      />
                    </div>
                    <span className="text-[12.5px] font-medium text-white/85">
                      {resumeProgressPercent}% completed · {bannerCourse.lecturesCount}
                    </span>
                  </div>
                </>
              ) : (
                <p className="mt-2 text-[14px] leading-relaxed text-white/80">
                  {bannerCourse.level}, {bannerCourse.totalHours}
                  {bannerCourse.tagline ? `. ${bannerCourse.tagline}` : ""}
                </p>
              )}
            </div>

            <div className="relative z-10 shrink-0">
              {bannerHref ? (
                <Link
                  href={bannerHref}
                  className="inline-flex h-10 items-center justify-center rounded-md bg-white px-5 text-[13.5px] font-semibold text-[#0A4A3A] shadow-xs transition-colors hover:bg-[#E6F4EF]"
                >
                  {returningCourse ? "Resume course" : "Start learning"}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setMode(returningCourse ? "my" : "all")}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-md bg-white px-5 text-[13.5px] font-semibold text-[#0A4A3A] shadow-xs transition-colors hover:bg-[#E6F4EF]"
                >
                  {returningCourse ? "Resume course" : "Start learning"}
                </button>
              )}
            </div>
          </section>
        )}

        {/* 2-Column Catalog Layout: Courses Sidebar + Cards Grid */}
        <div
          id="courses-catalog-grid"
          className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8"
        >
          {/* Left Filter Sidebar: Courses Tabs + Categories + Level */}
          <aside className="w-full shrink-0 lg:w-56 lg:flex-none" aria-label="Filter courses">
            <h3 className="mb-3 flex h-9 items-center text-[15px] font-bold text-[#1C2421] lg:mb-7">
              Courses
            </h3>

            {/* Courses List (All / My / University) */}
            <div
              role="tablist"
              aria-label="Course view"
              className="flex flex-row gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
            >
              {tabs.map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMode(tab.id)}
                    className={cn(
                      "shrink-0 cursor-pointer rounded-md px-3.5 py-2 text-left text-[13.5px] whitespace-nowrap transition-colors",
                      active
                        ? "bg-[#0A4A3A] font-semibold text-white shadow-2xs"
                        : "font-medium text-[#5A6661] hover:bg-[#E6F4EF]/80 hover:text-[#0A4A3A]",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Topics List */}
            <div className="mt-6">
              <h3 className="mb-2.5 text-[15px] font-bold text-[#1C2421]">Topics</h3>
              <div className="flex flex-row gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
                {TOPIC_OPTIONS.map(({ label, Icon, color }) => {
                  const active = categoryFilter === label;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setCategoryFilter(active ? "all" : label)}
                      aria-pressed={active}
                      className={cn(
                        "flex shrink-0 cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-left text-[13.5px] whitespace-nowrap transition-colors",
                        active
                          ? "bg-[#0A4A3A] font-semibold text-white shadow-2xs"
                          : "font-medium text-[#5A6661] hover:bg-[#E6F4EF]/80 hover:text-[#1C2421]",
                      )}
                    >
                      <span
                        style={{ color: active ? "#FFFFFF" : color }}
                        className="flex size-5 shrink-0 items-center justify-center"
                      >
                        <Icon className="size-4" aria-hidden={true} />
                      </span>
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Right Courses Content */}
          <div className="min-w-0 flex-1">
            {/* Count, Search & Sort Row */}
            <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="shrink-0 text-[14px] font-medium text-[#5A6661]">
                <span className="font-semibold text-[#1C2421]">{visibleCourses.length}</span>{" "}
                {visibleCourses.length === 1 ? "course" : "courses"}
              </p>

              <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-end">
                <div className="relative w-full sm:max-w-xs">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8A9691]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search courses..."
                    aria-label="Search courses"
                    className="h-9 w-full rounded-lg border border-[#E6EBF0] bg-white pr-8 pl-9 text-[13.5px] text-[#1C2421] shadow-2xs transition-all outline-none placeholder:text-[#8A9691] hover:border-[#0F7A5F]/50 focus:border-[#0F7A5F] focus:ring-2 focus:ring-[#0F7A5F]/15"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#8A9691] transition-colors hover:bg-[#EDF1F5] hover:text-[#1C2421]"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger className="group inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[#E6EBF0] bg-white px-3 text-[13.5px] text-[#1C2421] shadow-2xs transition-all outline-none hover:border-[#0F7A5F]/50 hover:bg-[#F7FBF9] focus-visible:border-[#0F7A5F] focus-visible:ring-2 focus-visible:ring-[#0F7A5F]/15">
                    <ArrowUpDown className="size-3.5 text-[#0F7A5F]" aria-hidden="true" />
                    <span className="text-[#5A6661]">Sort:</span>
                    <span className="font-semibold text-[#1C2421]">
                      {SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label ?? "Recommended"}
                    </span>
                    <svg
                      viewBox="0 0 10 6"
                      className="h-1 w-2 shrink-0 text-[#5A6661] transition-transform duration-150 group-aria-[expanded=true]:rotate-180"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M0 0.5L5 5.5L10 0.5H0Z" />
                    </svg>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    sideOffset={6}
                    className="font-fustat w-48 rounded-lg border border-[#E6EBF0] bg-white p-1.5 shadow-[0_12px_28px_-12px_rgba(20,28,25,0.18)]"
                  >
                    {SORT_OPTIONS.map((opt) => {
                      const active = sortBy === opt.value;
                      return (
                        <DropdownMenuItem
                          key={opt.value}
                          onClick={() => setSortBy(opt.value)}
                          className={cn(
                            "flex cursor-pointer items-center justify-between rounded-md px-2.5 py-2 text-[13px] transition-colors",
                            active
                              ? "bg-[#E6F4EF] font-semibold text-[#0F7A5F] focus:bg-[#E6F4EF] focus:text-[#0F7A5F]"
                              : "font-medium text-[#1C2421] hover:bg-[#F3F6F5] focus:bg-[#F3F6F5]",
                          )}
                        >
                          <span>{opt.label}</span>
                          {active && <Check className="size-3.5 text-[#0F7A5F]" aria-hidden="true" />}
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {/* Grid States */}
            {isLoading ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex h-[420px] flex-col overflow-hidden rounded-xl border border-[#E6EBF0] bg-white"
                  >
                    <div className="h-[138px] animate-pulse bg-[#E6EBF0]/80" />
                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <div className="h-5 w-4/5 animate-pulse rounded bg-[#EDF1F5]" />
                      <div className="h-4 w-full animate-pulse rounded bg-[#EDF1F5]" />
                      <div className="flex gap-1.5 pt-1">
                        <div className="h-5 w-14 animate-pulse rounded bg-[#EDF1F5]" />
                        <div className="h-5 w-16 animate-pulse rounded bg-[#EDF1F5]" />
                      </div>
                      <div className="mt-auto space-y-2.5 border-t border-[#EDF1F5] pt-3.5">
                        <div className="h-6 w-24 animate-pulse rounded bg-[#EDF1F5]" />
                        <div className="h-10 w-full animate-pulse rounded-lg bg-[#E6F4EF]" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : isError ? (
              <div className="flex min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border border-[#F5DF9C] bg-[#FFF9E6]/60 px-6 py-10 text-center">
                <div className="flex size-12 items-center justify-center rounded-full bg-[#FFD45C]/30 text-[#C99714]">
                  <AlertCircle className="size-6" aria-hidden="true" />
                </div>
                <h3 className="mt-3.5 text-[16px] font-bold text-[#1C2421]">
                  {mode === "university"
                    ? "University courses aren't available yet"
                    : "Unable to load courses"}
                </h3>
                <p className="mt-1.5 max-w-md text-[13px] text-[#5A6661]">
                  {getErrorMessage(activeError, "Please check your connection and try again.")}
                </p>
                {mode === "university" && (
                  <button
                    type="button"
                    onClick={() => setMode("all")}
                    className="mt-5 inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-[#0F7A5F] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#0B634D]"
                  >
                    Browse all courses
                  </button>
                )}
              </div>
            ) : visibleCourses.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visibleCourses.map((course, idx) => (
                  <CatalogCourseCard key={course.id} course={course} index={idx} />
                ))}
              </div>
            ) : mode === "my" && enrolledCourses.length === 0 ? (
              <div className="flex min-h-[280px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#E6EBF0] bg-white p-8 text-center">
                <div className="flex size-12 items-center justify-center rounded-full bg-[#E6F4EF] text-[#0F7A5F]">
                  <BookOpen className="size-6" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-[16px] font-bold text-[#1C2421]">
                  No enrolled courses yet
                </h3>
                <p className="mt-1 max-w-md text-[13px] text-[#5A6661]">
                  Courses you enroll in will appear here so you can track your progress and pick up right where you left off.
                </p>
                <button
                  type="button"
                  onClick={() => setMode("all")}
                  className="mt-4 inline-flex h-10 cursor-pointer items-center justify-center rounded-lg bg-[#0F7A5F] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#0B634D]"
                >
                  Browse all courses
                </button>
              </div>
            ) : (
              <div className="flex w-full flex-col items-center justify-center rounded-xl border border-[#E6EBF0] bg-white px-6 py-14 text-center">
                {/* Stacked Cards Illustration */}
                <div className="relative mb-6 h-28 w-44" aria-hidden="true">
                  <div className="absolute top-3 left-2 h-22 w-18 -rotate-10 overflow-hidden rounded-lg border border-[#DCEAE4] bg-white shadow-2xs">
                    <div className="h-9 bg-[#E6F0EC]" />
                    <div className="space-y-1.5 p-2">
                      <div className="h-1.5 w-10 rounded-full bg-[#EDF1F5]" />
                      <div className="h-1.5 w-8 rounded-full bg-[#EDF1F5]" />
                    </div>
                  </div>

                  <div className="absolute top-3 right-2 h-22 w-18 rotate-10 overflow-hidden rounded-lg border border-[#DCEAE4] bg-white shadow-2xs">
                    <div className="h-9 bg-[#E6F0EC]" />
                    <div className="space-y-1.5 p-2">
                      <div className="h-1.5 w-10 rounded-full bg-[#EDF1F5]" />
                      <div className="h-1.5 w-8 rounded-full bg-[#EDF1F5]" />
                    </div>
                  </div>

                  <div className="absolute top-0 left-1/2 h-24 w-20 -translate-x-1/2 overflow-hidden rounded-lg border border-[#CFE2DA] bg-white shadow-xs">
                    <div className="h-10 bg-[#DCEBE4]" />
                    <div className="space-y-1.5 p-2.5">
                      <div className="h-1.5 w-12 rounded-full bg-[#E6ECEA]" />
                      <div className="h-1.5 w-9 rounded-full bg-[#EDF1F5]" />
                    </div>
                  </div>

                  <div className="absolute right-8 bottom-0 flex size-11 items-center justify-center rounded-full bg-[#0F7A5F] text-white shadow-sm ring-4 ring-white">
                    <svg
                      viewBox="0 0 24 24"
                      className="size-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="11" cy="11" r="7" />
                      <path d="m20 20-3.5-3.5" />
                      <path d="M8.5 11h5" />
                    </svg>
                  </div>
                </div>

                <h3 className="text-[20px] font-bold tracking-[-0.015em] text-[#1C2421]">
                  {debouncedSearch
                    ? `Nothing for “${debouncedSearch}” yet`
                    : categoryFilter !== "all"
                      ? `Nothing for “${categoryFilter}” yet`
                      : "No courses found"}
                </h3>
                <p className="mt-1.5 max-w-md text-[13.5px] text-[#5A6661]">
                  Clear your filters, or jump to a topic we do teach.
                </p>

                {(levelFilter !== "all" || categoryFilter !== "all" || searchQuery.trim()) && (
                  <button
                    type="button"
                    onClick={() => {
                      setLevelFilter("all");
                      setCategoryFilter("all");
                      setSearchQuery("");
                    }}
                    className="mt-5 inline-flex h-10 cursor-pointer items-center justify-center rounded-lg bg-[#0F7A5F] px-5 text-[13.5px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#0B634D]"
                  >
                    Reset filters
                  </button>
                )}

                {(() => {
                  const availableTopics = TOPIC_OPTIONS.filter(
                    (topic) =>
                      topic.label !== categoryFilter &&
                      activeCourses.some((course) => matchesCategory(course, topic.label)),
                  ).slice(0, 4);

                  if (availableTopics.length === 0) return null;

                  return (
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      {availableTopics.map((topic) => (
                        <button
                          key={topic.label}
                          type="button"
                          onClick={() => {
                            setSearchQuery("");
                            setLevelFilter("all");
                            setCategoryFilter(topic.label);
                          }}
                          className="cursor-pointer rounded-md border border-[#DCE4E1] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#1C2421] transition-colors hover:border-[#0F7A5F]/50 hover:bg-[#E6F4EF]/60 hover:text-[#0F7A5F]"
                        >
                          {topic.label}
                        </button>
                      ))}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
