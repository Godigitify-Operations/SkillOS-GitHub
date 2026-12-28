"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  Layers,
  Play,
  ShieldCheck,
} from "lucide-react";
import {
  SiCplusplus,
  SiDocker,
  SiGo,
  SiJavascript,
  SiKubernetes,
  SiNextdotjs,
  SiNodedotjs,
  SiPostgresql,
  SiPython,
  SiReact,
  SiRust,
  SiTypescript,
} from "react-icons/si";
import { FaAws, FaBookOpen, FaFlag, FaJava } from "react-icons/fa6";
import type { ComponentType } from "react";
import { cn } from "@/lib/utils";
import { COURSES_PATH, STUDENT_CONTESTS_PATH, courseDetailsPath } from "@/lib/routes";
import type { CourseSummaryDto } from "@/services/courses-api";
import type { LearnerContestCard } from "@/services/learner-contests-api";
import type { CareerRoadmapDto } from "@/services/career-roadmaps-api";
import type { SkillProficiency } from "../../types/professional-dashboard";
import { FluidArrowRight } from "@/utils/fluid_arrow";

interface LastActivityAndContestsRowProps {
  enrolledCourses: CourseSummaryDto[];
  suggestedCourses?: CourseSummaryDto[];
  progressPercent?: number;
  contests: LearnerContestCard[];
  isCoursesLoading?: boolean;
  isContestsLoading?: boolean;
}

const PARTICIPANT_AVATARS = [
  "/auth/avatar-1.webp",
  "/auth/avatar-2.webp",
  "/auth/avatar-3.webp",
] as const;

function formatStartsIn(startIso: string, phase: LearnerContestCard["phase"]): string {
  if (phase === "live") return "Live now";
  if (phase === "ended") return "Ended";
  const start = new Date(startIso);
  if (Number.isNaN(start.getTime())) return "Upcoming";
  const diffMs = start.getTime() - Date.now();
  if (diffMs <= 0) return "Starting soon";
  const days = Math.floor(diffMs / 86_400_000);
  if (days >= 1) return `Starts in ${days} ${days === 1 ? "day" : "days"}`;
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours >= 1) return `Starts in ${hours} ${hours === 1 ? "hr" : "hrs"}`;
  const mins = Math.max(1, Math.floor(diffMs / 60_000));
  return `Starts in ${mins}m`;
}

interface ContinueLearningCardProps {
  enrolledCourses: CourseSummaryDto[];
  progressPercent?: number;
  isLoading?: boolean;
}

export function ContinueLearningCard({
  enrolledCourses,
  progressPercent = 0,
  isLoading = false,
}: ContinueLearningCardProps) {
  const course = enrolledCourses[0];
  const moreCount = Math.max(0, enrolledCourses.length - 1);
  const pct = Math.min(100, Math.max(0, Math.round(progressPercent)));

  return (
    <div className="flex flex-col gap-3">
      <h2 className="m-0 flex items-center gap-2 text-[18px] font-bold tracking-tight text-[var(--dash-text)]">
        <FaBookOpen
          className="size-[17px] shrink-0 text-[var(--dash-primary)]"
          aria-hidden="true"
        />
        <span className="leading-none">Continue learning</span>
      </h2>

      <div className="overflow-hidden rounded-lg bg-white shadow-xs">
        {isLoading ? (
          <div className="space-y-3 p-5">
            <div className="flex items-center gap-4">
              <div className="size-14 animate-pulse rounded-xl bg-[var(--dash-bg)]" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/2 animate-pulse rounded bg-[var(--dash-bg)]" />
                <div className="h-3 w-24 animate-pulse rounded bg-[var(--dash-bg)]" />
              </div>
            </div>
            <div className="h-2 w-full animate-pulse rounded-full bg-[var(--dash-bg)]" />
          </div>
        ) : course ? (
          (() => {
            const theme = detectCourseTheme(course, 0);
            const Icon = theme.icon;
            const detailsHref = courseDetailsPath(course.slug);

            return (
              <>
                {/* Top Course Header with subtle top-left corner glow */}
                <div
                  className="flex items-center gap-4 px-5 py-5"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle at top left, rgba(15, 122, 95, 0.14), transparent 46%)",
                  }}
                >
                  <div
                    className="flex size-14 shrink-0 items-center justify-center rounded-xl shadow-2xs"
                    style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
                  >
                    <Icon className="size-7" aria-hidden={true} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="m-0 truncate text-[16.5px] font-bold leading-snug text-[var(--dash-text)]">
                      {course.title}
                    </h3>
                    <div className="mt-0.5 text-[13px] font-semibold text-[var(--dash-primary)]">
                      {enrolledCourses.length > 1 ? `Overall: ${pct}% Completed` : `${pct}% Completed`}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] font-medium text-[var(--dash-text-muted)]">
                      {course.totalModules > 0 && (
                        <span className="inline-flex items-center gap-1.5">
                          <GraduationCap className="size-3.5 text-slate-400" aria-hidden="true" />
                          {course.totalModules}{" "}
                          {course.totalModules === 1 ? "module" : "modules"}
                        </span>
                      )}
                      {course.totalHours > 0 && (
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="size-3.5 text-slate-400" aria-hidden="true" />
                          {course.totalHours}h total
                        </span>
                      )}
                      {course.totalLessons > 0 && (
                        <span className="inline-flex items-center gap-1.5">
                          <Layers className="size-3.5 text-slate-400" aria-hidden="true" />
                          {course.totalLessons}{" "}
                          {course.totalLessons === 1 ? "lesson" : "lessons"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Middle Progress & Resume Row */}
                <div className="flex flex-col gap-4 border-t border-[var(--dash-border-subtle)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    <div className="hidden size-11 shrink-0 items-center justify-center rounded-full bg-[var(--dash-primary-soft)]/70 text-[var(--dash-primary)] sm:flex">
                      <BookOpen className="size-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14.5px] font-bold text-[var(--dash-text)]">
                        {course.subtitle || course.title}
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--dash-border-subtle)]">
                        <div
                          className="h-full min-w-[6px] rounded-full bg-[var(--dash-primary)] transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="mt-1.5 truncate text-[12px] text-[var(--dash-text-muted)]">
                        {[
                          course.category || "Course",
                          course.difficultyLevel,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                  </div>

                  <Link
                    href={detailsHref}
                    className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-[var(--dash-primary)] px-6 text-[13.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[var(--dash-primary-hover)]"
                  >
                    Resume
                  </Link>
                </div>

                {/* Footer Row */}
                <div className="flex items-center justify-between gap-2 border-t border-[var(--dash-border-subtle)] px-5 py-3 text-[13px]">
                  <span className="text-[var(--dash-text-muted)]">
                    {moreCount > 0 ? (
                      <>
                        <strong className="font-bold text-[var(--dash-text)]">
                          {moreCount} {moreCount === 1 ? "course" : "courses"}
                        </strong>{" "}
                        more in progress
                      </>
                    ) : (
                      "Continue where you left off"
                    )}
                  </span>

                  <Link
                    href={detailsHref}
                    className="font-semibold text-[var(--dash-primary)] underline underline-offset-2 transition-colors hover:text-[var(--dash-primary-hover)]"
                  >
                    View course
                  </Link>
                </div>
              </>
            );
          })()
        ) : (
          <div className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <h3 className="m-0 text-[15.5px] font-bold text-[var(--dash-text)]">
                Pick up where you left off
              </h3>
              <p className="m-0 mt-1 text-[13px] text-[var(--dash-text-muted)]">
                Start a course to track your lessons and resume right here.
              </p>
            </div>
            <Link
              href={COURSES_PATH}
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-[var(--dash-primary)] px-5 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[var(--dash-primary-hover)]"
            >
              Browse courses
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

interface LastActivityCardProps {
  enrolledCourses: CourseSummaryDto[];
  suggestedCourses?: CourseSummaryDto[];
  progressPercent?: number;
  isCoursesLoading?: boolean;
}

interface ContestsForYouCardProps {
  contests: LearnerContestCard[];
  isContestsLoading?: boolean;
  compact?: boolean;
}

interface SuggestedCoursesCardProps {
  courses: CourseSummaryDto[];
  skills: SkillProficiency[];
  goalLabel?: string;
  roadmap?: CareerRoadmapDto | null;
  isLoading?: boolean;
}

interface SkillChip {
  key: string;
  label: string;
  percentage?: number;
  keywords: string[];
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9+#\s]/g, " ").replace(/\s+/g, " ").trim();
}

function matchesCourse(course: CourseSummaryDto, keywords: string[]): boolean {
  const haystack = normalizeToken(`${course.title} ${course.subtitle ?? ""} ${course.category ?? ""}`);
  if (!haystack) return false;
  return keywords.some((kw) => {
    const clean = normalizeToken(kw);
    return clean.length >= 2 && haystack.includes(clean);
  });
}

function buildSkillChips(
  skills: SkillProficiency[],
  goalLabel?: string,
  roadmap?: CareerRoadmapDto | null,
): SkillChip[] {
  const chips: SkillChip[] = [];
  const seen = new Set<string>();

  // Prioritize skills with lowest proficiency (biggest growth opportunities)
  const sortedSkills = [...skills]
    .filter((s) => s.skill?.trim())
    .sort((a, b) => a.percentage - b.percentage);

  for (const s of sortedSkills) {
    const label = s.skill.trim();
    const key = normalizeToken(label);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    chips.push({
      key,
      label,
      percentage: s.percentage,
      keywords: [label],
    });
    if (chips.length >= 4) break;
  }

  // Supplement with roadmap stages if fewer than 4 skill chips exist
  if (chips.length < 4 && roadmap?.stages?.length) {
    for (const stage of roadmap.stages) {
      const label = stage.name.trim();
      const key = normalizeToken(label);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      chips.push({
        key,
        label,
        keywords: [label, ...(stage.skillKeywords ?? [])],
      });
      if (chips.length >= 4) break;
    }
  }

  // Fallback to goal label tokens
  if (chips.length === 0 && goalLabel?.trim()) {
    const shortGoal = goalLabel.split("(")[0]?.trim() || goalLabel.trim();
    chips.push({
      key: normalizeToken(shortGoal),
      label: shortGoal,
      keywords: [shortGoal],
    });
  }

  return chips;
}

type IconComponent = ComponentType<{ className?: string; style?: React.CSSProperties; "aria-hidden"?: boolean }>;

interface TechTheme {
  id: string;
  label: string;
  icon: IconComponent;
  bannerGradient: string;
  badgeBg: string;
  badgeText: string;
  watermarkColor: string;
  keywords: string[];
  isLanguageOrFramework: boolean;
}

const TECH_THEMES: TechTheme[] = [
  {
    id: "python",
    label: "Python",
    icon: SiPython,
    bannerGradient: "linear-gradient(135deg, #FBBF24 0%, #F59E0B 48%, #EA8A3C 100%)",
    badgeBg: "#FDE68A",
    badgeText: "#A16207",
    watermarkColor: "#FEF08A",
    keywords: ["python", "django", "flask", "fastapi", "pyspark", "pandas"],
    isLanguageOrFramework: true,
  },
  {
    id: "react",
    label: "React",
    icon: SiReact,
    bannerGradient: "linear-gradient(135deg, #38BDF8 0%, #0EA5E9 55%, #0284C7 100%)",
    badgeBg: "#BAE6FD",
    badgeText: "#0369A1",
    watermarkColor: "#E0F2FE",
    keywords: ["react", "react.js", "reactjs", "react native"],
    isLanguageOrFramework: true,
  },
  {
    id: "nextjs",
    label: "Next.js",
    icon: SiNextdotjs,
    bannerGradient: "linear-gradient(135deg, #334155 0%, #1E293B 55%, #0F172A 100%)",
    badgeBg: "#E2E8F0",
    badgeText: "#0F172A",
    watermarkColor: "#CBD5E1",
    keywords: ["next.js", "nextjs"],
    isLanguageOrFramework: true,
  },
  {
    id: "typescript",
    label: "TypeScript",
    icon: SiTypescript,
    bannerGradient: "linear-gradient(135deg, #60A5FA 0%, #3178C6 55%, #1E40AF 100%)",
    badgeBg: "#BFDBFE",
    badgeText: "#1E40AF",
    watermarkColor: "#DBEAFE",
    keywords: ["typescript"],
    isLanguageOrFramework: true,
  },
  {
    id: "nodejs",
    label: "Node.js",
    icon: SiNodedotjs,
    bannerGradient: "linear-gradient(135deg, #4ADE80 0%, #16A34A 55%, #15803D 100%)",
    badgeBg: "#BBF7D0",
    badgeText: "#166534",
    watermarkColor: "#DCFCE7",
    keywords: ["node.js", "nodejs", "express"],
    isLanguageOrFramework: true,
  },
  {
    id: "javascript",
    label: "JavaScript",
    icon: SiJavascript,
    bannerGradient: "linear-gradient(135deg, #FACC15 0%, #EAB308 55%, #CA8A04 100%)",
    badgeBg: "#FEF08A",
    badgeText: "#854D0E",
    watermarkColor: "#FEF9C3",
    keywords: ["javascript", "vue", "angular", "frontend"],
    isLanguageOrFramework: true,
  },
  {
    id: "java",
    label: "Java",
    icon: FaJava,
    bannerGradient: "linear-gradient(135deg, #FB923C 0%, #EA580C 55%, #C2410C 100%)",
    badgeBg: "#FED7AA",
    badgeText: "#9A3412",
    watermarkColor: "#FFEDD5",
    keywords: ["java", "spring", "spring boot"],
    isLanguageOrFramework: true,
  },
  {
    id: "cpp",
    label: "C++",
    icon: SiCplusplus,
    bannerGradient: "linear-gradient(135deg, #60A5FA 0%, #2563EB 55%, #1D4ED8 100%)",
    badgeBg: "#BFDBFE",
    badgeText: "#1E3A8A",
    watermarkColor: "#DBEAFE",
    keywords: ["c++", "cpp"],
    isLanguageOrFramework: true,
  },
  {
    id: "go",
    label: "Go",
    icon: SiGo,
    bannerGradient: "linear-gradient(135deg, #22D3EE 0%, #06B6D4 55%, #0E7490 100%)",
    badgeBg: "#A5F3FC",
    badgeText: "#155E75",
    watermarkColor: "#CFFAFE",
    keywords: ["golang", "go lang"],
    isLanguageOrFramework: true,
  },
  {
    id: "rust",
    label: "Rust",
    icon: SiRust,
    bannerGradient: "linear-gradient(135deg, #FDBA74 0%, #C2410C 60%, #7C2D12 100%)",
    badgeBg: "#FED7AA",
    badgeText: "#7C2D12",
    watermarkColor: "#FFEDD5",
    keywords: ["rust"],
    isLanguageOrFramework: true,
  },
  {
    id: "sql",
    label: "SQL & Data",
    icon: SiPostgresql,
    bannerGradient: "linear-gradient(135deg, #34D399 0%, #0F7A5F 100%)",
    badgeBg: "#A7F3D0",
    badgeText: "#065F46",
    watermarkColor: "#D1FAE5",
    keywords: ["sql", "postgres", "postgresql", "mysql", "mongodb", "database", "redis"],
    isLanguageOrFramework: true,
  },
  {
    id: "kubernetes",
    label: "Kubernetes",
    icon: SiKubernetes,
    bannerGradient: "linear-gradient(135deg, #818CF8 0%, #4F46E5 55%, #3730A3 100%)",
    badgeBg: "#C7D2FE",
    badgeText: "#3730A3",
    watermarkColor: "#E0E7FF",
    keywords: ["kubernetes", "k8s"],
    isLanguageOrFramework: true,
  },
  {
    id: "docker",
    label: "Docker",
    icon: SiDocker,
    bannerGradient: "linear-gradient(135deg, #38BDF8 0%, #2496ED 55%, #1D4ED8 100%)",
    badgeBg: "#BAE6FD",
    badgeText: "#0369A1",
    watermarkColor: "#E0F2FE",
    keywords: ["docker", "container"],
    isLanguageOrFramework: true,
  },
  {
    id: "cloud",
    label: "Cloud & AWS",
    icon: FaAws,
    bannerGradient: "linear-gradient(135deg, #FBBF24 0%, #F97316 55%, #C2410C 100%)",
    badgeBg: "#FED7AA",
    badgeText: "#9A3412",
    watermarkColor: "#FFEDD5",
    keywords: ["aws", "azure", "gcp", "devops", "cloud", "terraform"],
    isLanguageOrFramework: false,
  },
  {
    id: "security",
    label: "Security",
    icon: ShieldCheck,
    bannerGradient: "linear-gradient(135deg, #2DD4BF 0%, #0D9488 55%, #0F766E 100%)",
    badgeBg: "#99F6E4",
    badgeText: "#115E59",
    watermarkColor: "#CCFBF1",
    keywords: ["security", "pentesting", "cyber", "owasp", "appsec"],
    isLanguageOrFramework: false,
  },
  {
    id: "system-design",
    label: "System Design",
    icon: Layers,
    bannerGradient: "linear-gradient(135deg, #38BDF8 0%, #0284C7 55%, #0369A1 100%)",
    badgeBg: "#BAE6FD",
    badgeText: "#075985",
    watermarkColor: "#E0F2FE",
    keywords: ["system design", "distributed", "architecture", "microservices"],
    isLanguageOrFramework: false,
  },
];

const FALLBACK_THEMES: TechTheme[] = [
  TECH_THEMES[0], // Python amber-orange
  TECH_THEMES[11], // Kubernetes indigo
  TECH_THEMES[10], // PostgreSQL emerald
];

function detectCourseTheme(course: CourseSummaryDto, idx: number): TechTheme {
  const haystack = normalizeToken(`${course.title} ${course.subtitle ?? ""} ${course.category ?? ""}`);
  for (const theme of TECH_THEMES) {
    if (theme.keywords.some((kw) => haystack.includes(normalizeToken(kw)))) {
      return theme;
    }
  }
  return FALLBACK_THEMES[idx % FALLBACK_THEMES.length];
}

export function SuggestedCoursesCard({
  courses,
  skills,
  goalLabel,
  roadmap,
  isLoading = false,
}: SuggestedCoursesCardProps) {
  const skillChips = useMemo(
    () => buildSkillChips(skills, goalLabel, roadmap),
    [skills, goalLabel, roadmap],
  );

  const rankedCourses = useMemo(() => {
    const scored = courses.map((course, idx) => {
      const theme = detectCourseTheme(course, idx);
      let score = theme.isLanguageOrFramework ? 12 : 0;

      for (const chip of skillChips) {
        if (matchesCourse(course, chip.keywords)) {
          const gapBoost = chip.percentage !== undefined ? (100 - chip.percentage) / 25 : 2;
          score += 10 + gapBoost;
        }
      }

      score += (course.averageRating || 0) * 0.5;
      return { course, theme, score };
    });

    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }, [courses, skillChips]);

  return (
    <div className="flex flex-col gap-3.5">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="m-0 flex items-center gap-2 text-[18px] font-bold tracking-tight text-[var(--dash-text)]">
          <FaFlag
            className="size-[16px] shrink-0 text-[var(--dash-primary)]"
            aria-hidden="true"
          />
          <span className="leading-none">Courses recommended for you</span>
        </h2>
        <Link
          href={COURSES_PATH}
          className="text-xs font-semibold text-[var(--dash-primary)] transition-colors hover:text-[var(--dash-primary-hover)] hover:underline"
        >
          View all courses
        </Link>
      </div>

      {/* Language / Framework Track Cards */}
      {isLoading ? (
        <div className="grid max-w-[760px] grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-[220px] animate-pulse rounded-lg bg-white/80"
            />
          ))}
        </div>
      ) : rankedCourses.length > 0 ? (
        <div className="grid max-w-[760px] grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {rankedCourses.map(({ course, theme }) => {
            const detailsHref = courseDetailsPath(course.slug);
            const Icon = theme.icon;
            const metaParts = [
              course.totalModules > 0
                ? `${course.totalModules} ${course.totalModules === 1 ? "Module" : "Modules"}`
                : course.totalHours > 0
                  ? `${course.totalHours}h`
                  : null,
              course.totalLearners > 0
                ? `${course.totalLearners.toLocaleString("en-IN")} ${course.totalLearners === 1 ? "learner" : "learners"}`
                : course.difficultyLevel || null,
            ].filter(Boolean);

            return (
              <Link
                key={course.id}
                href={detailsHref}
                scroll={true}
                className="group flex flex-col overflow-hidden rounded-lg bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-16px_rgba(20,28,25,0.2)]"
              >
                {/* Top Colored Gradient Banner with Concentric Arcs & Watermark Icon */}
                <div
                  className="relative h-[84px] w-full overflow-hidden"
                  style={{ background: theme.bannerGradient }}
                >
                  {/* Concentric subtle arcs */}
                  <svg
                    viewBox="0 0 280 96"
                    preserveAspectRatio="xMaxYMid slice"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    aria-hidden="true"
                  >
                    <circle cx="242" cy="52" r="36" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
                    <circle cx="242" cy="52" r="60" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
                    <circle cx="242" cy="52" r="84" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
                    <circle cx="242" cy="52" r="108" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1.2" />
                  </svg>

                  {/* Large authentic brand icon watermark bleeding off top-right */}
                  <Icon
                    className="pointer-events-none absolute -top-2.5 -right-2.5 size-[96px] opacity-35 transition-transform duration-300 group-hover:scale-105"
                    style={{ color: theme.watermarkColor }}
                    aria-hidden={true}
                  />
                </div>

                {/* Floating Squircle Language/Framework Badge */}
                <div className="relative px-3.5">
                  <div
                    className="-mt-6 flex size-11 items-center justify-center rounded-xl border-[3px] border-white shadow-xs transition-transform duration-200 group-hover:scale-105"
                    style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
                  >
                    <Icon className="size-5" aria-hidden={true} />
                  </div>
                </div>

                {/* Content */}
                <div className="flex flex-1 flex-col px-3.5 pt-2.5 pb-3.5">
                  <h3
                    className="m-0 line-clamp-2 text-[14.5px] font-bold leading-snug text-[var(--dash-text)] transition-colors group-hover:text-[var(--dash-primary)]"
                    title={course.title}
                  >
                    {course.title}
                  </h3>

                  {metaParts.length > 0 && (
                    <div className="mt-1 text-[11.5px] font-medium text-[var(--dash-text-muted)]">
                      {metaParts.join(" · ")}
                    </div>
                  )}

                  {course.subtitle && (
                    <p className="m-0 mt-2 line-clamp-2 text-[12px] leading-relaxed text-[var(--dash-text-muted)]">
                      {course.subtitle}
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-start justify-between gap-4 rounded-lg bg-white p-5 shadow-xs sm:flex-row sm:items-center">
          <div>
            <h3 className="m-0 text-[15px] font-bold text-[var(--dash-text)]">
              No matching courses found yet
            </h3>
            <p className="m-0 mt-1 text-[13px] text-[var(--dash-text-muted)]">
              Browse the full catalog to pick courses tailored to your goals.
            </p>
          </div>
          <Link
            href={COURSES_PATH}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[var(--dash-primary)] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--dash-primary-hover)]"
          >
            <span>Browse courses</span>
          </Link>
        </div>
      )}
    </div>
  );
}

export function LastActivityCard({
  enrolledCourses,
  suggestedCourses = [],
  progressPercent = 0,
  isCoursesLoading,
}: LastActivityCardProps) {
  const lastCourse = enrolledCourses[0];

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="m-0 text-[18px] font-bold tracking-tight text-[#0D1538]">
          Your last activity
        </h2>
        <Link
          href={COURSES_PATH}
          className="text-xs font-semibold text-[#364DD2] hover:underline"
        >
          View all courses
        </Link>
      </div>

      <div className="flex flex-1 flex-col justify-between rounded-lg border border-indigo-100/90 bg-gradient-to-br from-[#EEF2FF]/70 via-white to-[#FFF4EB]/70 p-5 shadow-[0_6px_24px_-16px_rgba(15,23,42,0.12)] sm:p-6">
        {isCoursesLoading ? (
          <div className="space-y-4">
            <div className="h-5 w-32 animate-pulse rounded bg-slate-100" />
            <div className="h-6 w-2/3 animate-pulse rounded bg-slate-100" />
            <div className="h-20 w-full animate-pulse rounded-xl bg-slate-100" />
          </div>
        ) : lastCourse ? (
          <>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#5E6789]">
                <span className="font-semibold text-[#0D1538]">
                  {lastCourse.category || "Course"}
                </span>
                {lastCourse.difficultyLevel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{lastCourse.difficultyLevel}</span>
                  </>
                )}
                {lastCourse.totalHours > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{lastCourse.totalHours}h total</span>
                  </>
                )}
              </div>
              <h3 className="m-0 text-[20px] font-bold leading-snug tracking-tight text-[#0D1538]">
                {lastCourse.title}
              </h3>
              {lastCourse.subtitle && (
                <p className="m-0 line-clamp-1 text-[13.5px] text-[#5E6789]">
                  {lastCourse.subtitle}
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-[26px] font-bold leading-none tracking-tight text-[#0D1538] tabular-nums">
                    {Math.min(100, Math.max(0, progressPercent))}%
                  </span>
                  <span className="text-xs font-medium text-[#5E6789]">
                    complete
                    {lastCourse.totalModules > 0
                      ? ` · ${lastCourse.totalModules} ${lastCourse.totalModules === 1 ? "module" : "modules"}`
                      : lastCourse.totalLessons > 0
                        ? ` · ${lastCourse.totalLessons} ${lastCourse.totalLessons === 1 ? "lesson" : "lessons"}`
                        : ""}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                  <div
                    className="h-full rounded-full bg-[#364DD2] transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
                  />
                </div>
              </div>

              <Link
                href={courseDetailsPath(lastCourse.slug)}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#0D1538] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#19255a]"
              >
                <Play className="size-3 fill-current" aria-hidden="true" />
                <span>Continue learning</span>
              </Link>
            </div>
          </>
        ) : (
          <div className="grid flex-1 grid-cols-1 items-start gap-6 sm:grid-cols-12 sm:gap-8">
            <div className="flex h-full flex-col justify-between sm:col-span-5 sm:pr-2">
              <div>
                <h3 className="m-0 text-[19px] font-bold leading-snug tracking-tight text-[#0D1538]">
                  No courses started yet
                </h3>
                <p className="mt-4 mb-0 max-w-[240px] text-[13px] leading-relaxed text-[#5E6789]">
                  Enroll in a course to track your progress and resume here.
                </p>
              </div>
              <div className="pt-8">
                <Link
                  href={COURSES_PATH}
                  className="group/cta inline-flex items-center justify-center gap-2 rounded-md bg-[#0D1538] px-5 py-2.5 text-[13px] font-semibold text-white shadow-xs transition-all hover:bg-[#19255a]"
                >
                  <span>Browse courses</span>
                  <FluidArrowRight
                    size={15}
                    strokeWidth={2.2}
                    className="transition-transform group-hover/cta:translate-x-0.5"
                  />
                </Link>
              </div>
            </div>

            <div className="sm:col-span-7 sm:border-l sm:border-indigo-100/80 sm:pl-6">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wider text-[#5E6789] uppercase">
                  Good places to start
                </span>
              </div>
              <div className="space-y-1">
                {suggestedCourses.slice(0, 3).map((course) => (
                  <Link
                    key={course.id}
                    href={courseDetailsPath(course.slug)}
                    className="group flex items-center justify-between gap-3 rounded-lg px-2.5 py-2.5 transition-all hover:bg-[#EEF2FF]/70"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-semibold text-[#0D1538] transition-colors group-hover:text-[#364DD2]">
                        {course.title}
                      </div>
                      <div className="mt-0.5 text-[11.5px] text-[#5E6789] tabular-nums">
                        {[
                          course.difficultyLevel,
                          course.totalHours > 0 ? `${course.totalHours}h` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                    <ChevronRight
                      className="size-4 shrink-0 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-[#364DD2]"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
                {suggestedCourses.length === 0 && (
                  <div className="py-4 text-xs text-[#5E6789]">
                    Explore the catalog to find your next course.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ContestsForYouCard({
  contests,
  isContestsLoading,
  compact = false,
}: ContestsForYouCardProps) {
  const [contestTab, setContestTab] = useState<"upcoming" | "registered">("upcoming");
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const upcomingContests = useMemo(
    () => contests.filter((c) => c.phase === "upcoming" || c.phase === "live"),
    [contests],
  );
  const registeredContests = useMemo(
    () => contests.filter((c) => c.isJoined),
    [contests],
  );

  const activeList = contestTab === "upcoming" ? upcomingContests : registeredContests;
  const safeSlideIdx = activeList.length > 0 ? slideIdx % activeList.length : 0;
  const activeContest = activeList[safeSlideIdx];

  useEffect(() => {
    if (compact || paused || activeList.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIdx((i) => (i + 1) % activeList.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [compact, paused, activeList.length]);

  const handleTabChange = (next: "upcoming" | "registered") => {
    setContestTab(next);
    setSlideIdx(0);
  };

  if (compact) {
    return (
      <div className="flex flex-col rounded-lg bg-white p-5 shadow-xs sm:p-6">
        <h2 className="m-0 text-[15px] font-bold tracking-tight text-[var(--dash-text)]">
          Contests for you
        </h2>

        {isContestsLoading ? (
          <div className="mt-3 space-y-2">
            <div className="h-3.5 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-100" />
          </div>
        ) : upcomingContests.length > 0 ? (
          <div className="mt-2.5 space-y-1.5">
            <p className="m-0 text-[13px] font-semibold text-[var(--dash-text)]">
              {upcomingContests[0].title}
            </p>
            <p className="m-0 text-xs text-[var(--dash-text-muted)]">
              {formatStartsIn(upcomingContests[0].startIso, upcomingContests[0].phase)}
              {registeredContests.length > 0
                ? ` · Registered for ${registeredContests.length}.`
                : "."}
            </p>
          </div>
        ) : (
          <p className="m-0 mt-2.5 text-[13px] leading-relaxed text-[var(--dash-text-muted)]">
            {registeredContests.length > 0
              ? `No upcoming contests right now. You're registered for ${registeredContests.length}.`
              : "No upcoming contests right now. Check back soon for new challenges."}
          </p>
        )}

        <Link
          href={STUDENT_CONTESTS_PATH}
          className="mt-4 inline-flex text-[13px] font-semibold text-[var(--dash-primary)] hover:underline"
        >
          View all contests
        </Link>
      </div>
    );
  }

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="flex flex-col overflow-hidden rounded-lg bg-gradient-to-br from-[#0A4A3A] via-[#0E5E49] to-[#083B2E] p-4 text-white shadow-[0_12px_30px_-14px_rgba(8,59,46,0.55)]"
    >
      {/* Heading + View all inside card */}
      <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
        <h2 className="m-0 text-[15px] font-bold leading-tight tracking-tight text-white">
          Contests for you
        </h2>
        <Link
          href={STUDENT_CONTESTS_PATH}
          className="text-[12px] font-semibold text-white/90 underline underline-offset-2 hover:text-white"
        >
          View all
        </Link>
      </div>

      {/* Tabs + Arrows */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[var(--dash-banner-from)]/40 p-0.5">
          <button
            type="button"
            onClick={() => handleTabChange("upcoming")}
            className={cn(
              "cursor-pointer whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition-all",
              contestTab === "upcoming"
                ? "bg-white text-[var(--dash-primary)] shadow-xs"
                : "text-white/90 hover:text-white",
            )}
          >
            Upcoming ({upcomingContests.length})
          </button>
          <button
            type="button"
            onClick={() => handleTabChange("registered")}
            className={cn(
              "cursor-pointer whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition-all",
              contestTab === "registered"
                ? "bg-white text-[var(--dash-primary)] shadow-xs"
                : "text-white/90 hover:text-white",
            )}
          >
            Registered ({registeredContests.length})
          </button>
        </div>

        {activeList.length > 1 && (
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous contest"
              onClick={() =>
                setSlideIdx((i) => (i - 1 + activeList.length) % activeList.length)
              }
              className="flex size-7 cursor-pointer items-center justify-center rounded-full bg-[var(--dash-banner-from)]/40 text-white transition-colors hover:bg-[var(--dash-banner-from)]/60"
            >
              <ChevronLeft className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label="Next contest"
              onClick={() => setSlideIdx((i) => (i + 1) % activeList.length)}
              className="flex size-7 cursor-pointer items-center justify-center rounded-full bg-[var(--dash-banner-from)]/40 text-white transition-colors hover:bg-[var(--dash-banner-from)]/60"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Active contest content */}
      {isContestsLoading ? (
        <div className="mt-3.5 space-y-2 border-t border-white/15 pt-3.5">
          <div className="h-4 w-3/4 animate-pulse rounded bg-white/15" />
          <div className="h-7 w-full animate-pulse rounded-lg bg-white/15" />
        </div>
      ) : activeContest ? (
        <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-white/15 pt-3.5">
          <div className="min-w-0 flex-1">
            <h3 className="m-0 truncate text-[15px] font-bold leading-snug tracking-tight text-white">
              {activeContest.title}
            </h3>

            {/* Stacked avatars + joined count + phase inline */}
            <div className="mt-1.5 flex items-center gap-2">
              <div className="flex shrink-0 -space-x-1.5">
                {PARTICIPANT_AVATARS.map((src, i) => (
                  <img
                    key={src}
                    src={src}
                    alt=""
                    className="size-5 rounded-full border-[1.5px] border-[#0C5341] object-cover"
                    style={{ zIndex: PARTICIPANT_AVATARS.length - i }}
                  />
                ))}
              </div>
              <span className="truncate text-[11.5px] font-medium text-white/80">
                {activeContest.participantsCount > 1
                  ? `+${activeContest.participantsCount} joined`
                  : activeContest.participantsCount === 1
                    ? "1 joined"
                    : "Open"}
                {" · "}
                {formatStartsIn(activeContest.startIso, activeContest.phase)}
              </span>
            </div>
          </div>

          <Link
            href={`${STUDENT_CONTESTS_PATH}/${encodeURIComponent(activeContest.slug)}`}
            className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-white px-3.5 text-[12px] font-semibold text-[var(--dash-primary)] shadow-xs transition-opacity hover:opacity-90"
          >
            {activeContest.isJoined ? "View contest" : "Register"}
          </Link>
        </div>
      ) : (
        <div className="mt-3 flex flex-1 flex-col items-center justify-center gap-3 px-2 text-center">
          {/* Detailed desert night illustration */}
          <svg
            width="148"
            height="82"
            viewBox="0 0 196 108"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <defs>
              <radialGradient id="desertMoonGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFD45C" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#FFD45C" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="duneBack" x1="0" y1="62" x2="0" y2="96" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#1B7A62" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#0C4A3B" stopOpacity="0.2" />
              </linearGradient>
              <linearGradient id="duneFront" x1="0" y1="74" x2="0" y2="104" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#268D72" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#093B2E" stopOpacity="0.35" />
              </linearGradient>
            </defs>

            {/* Crescent moon glow + moon */}
            <circle cx="144" cy="28" r="24" fill="url(#desertMoonGlow)" />
            <path
              d="M148 16C141.4 16 136 21.4 136 28C136 34.6 141.4 40 148 40C149.4 40 150.7 39.8 152 39.3C147.6 37.8 144.4 33.4 144.4 28C144.4 22.6 147.6 18.2 152 16.7C150.7 16.2 149.4 16 148 16Z"
              fill="#FFD45C"
              fillOpacity="0.92"
            />

            {/* Stars & sparkles */}
            <path
              d="M44 18L45.3 21.7L49 23L45.3 24.3L44 28L42.7 24.3L39 23L42.7 21.7L44 18Z"
              fill="#FFD45C"
              fillOpacity="0.7"
            />
            <path
              d="M112 16L112.9 18.6L115.5 19.5L112.9 20.4L112 23L111.1 20.4L108.5 19.5L111.1 18.6L112 16Z"
              fill="white"
              fillOpacity="0.55"
            />
            <circle cx="72" cy="14" r="1.4" fill="white" fillOpacity="0.5" />
            <circle cx="28" cy="36" r="1.2" fill="white" fillOpacity="0.4" />
            <circle cx="168" cy="44" r="1.2" fill="#FFD45C" fillOpacity="0.45" />
            <circle cx="122" cy="42" r="1" fill="white" fillOpacity="0.35" />
            <circle cx="60" cy="40" r="1" fill="white" fillOpacity="0.35" />

            {/* Back mesa / distant desert ridges */}
            <path
              d="M10 82L34 62H68L82 74L112 66L138 78L164 68L186 82V94H10V82Z"
              fill="#0D4F3E"
              fillOpacity="0.48"
            />

            {/* Back rolling sand dune */}
            <path
              d="M6 88C34 68 68 66 98 76C128 86 160 66 190 84V98H6V88Z"
              fill="url(#duneBack)"
            />

            {/* Left smaller saguaro cactus */}
            <g strokeLinecap="round" strokeLinejoin="round">
              <path
                d="M46 84V56M46 69H40.5C39.1 69 38 67.9 38 66.5V60M46 65H51.5C52.9 65 54 63.9 54 62.5V58"
                stroke="#D7F3E9"
                strokeOpacity="0.5"
                strokeWidth="4.5"
              />
              <path d="M46 81V59" stroke="#0A4A3A" strokeOpacity="0.3" strokeWidth="1" />
            </g>

            {/* Right distant cactus */}
            <path
              d="M152 84V63M152 74H147.5C146.4 74 145.5 73.1 145.5 72V67M152 71H156.5C157.6 71 158.5 70.1 158.5 69V65"
              stroke="#D7F3E9"
              strokeOpacity="0.42"
              strokeWidth="3.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Main detailed center saguaro cactus */}
            <g strokeLinecap="round" strokeLinejoin="round">
              <path
                d="M98 89V34M98 63H87.5C84.7 63 82.5 60.8 82.5 58V46M98 55H108.5C111.3 55 113.5 52.8 113.5 50V40"
                stroke="#E8FAF3"
                strokeOpacity="0.72"
                strokeWidth="8.5"
              />
              {/* Crisp vertical cactus ribs */}
              <path d="M98 84V36" stroke="#0B503F" strokeOpacity="0.38" strokeWidth="1.2" />
              <path d="M95.6 84V38" stroke="#0B503F" strokeOpacity="0.22" strokeWidth="0.9" />
              <path d="M100.4 84V38" stroke="#0B503F" strokeOpacity="0.22" strokeWidth="0.9" />
            </g>

            {/* Foreground rolling sand dune with rim highlight */}
            <path
              d="M4 96C38 80 72 80 104 88C136 96 164 82 192 94C170 102 132 105 98 105C60 105 26 102 4 96Z"
              fill="url(#duneFront)"
            />
            <path
              d="M12 93C44 80 74 81 104 88C134 95 160 85 186 92"
              stroke="#A8E8D2"
              strokeOpacity="0.28"
              strokeWidth="1.2"
              strokeLinecap="round"
            />

            {/* Small desert grass tufts */}
            <path
              d="M66 89L64 84M66 89L66 83M66 89L69 85M128 92L126 88M128 92L129 87M128 92L131 89"
              stroke="#D7F3E9"
              strokeOpacity="0.45"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>

          <p className="m-0 text-center text-[13px] font-bold leading-snug text-white">
            {contestTab === "registered"
              ? "No registered contests yet!"
              : "No upcoming contests right now!"}
          </p>
        </div>
      )}

      {/* Dots */}
      {activeList.length > 1 && (
        <div className="mt-2.5 flex shrink-0 items-center justify-center gap-1.5">
          {activeList.slice(0, 6).map((c, idx) => (
            <button
              key={c.id}
              type="button"
              aria-label={`Show contest ${idx + 1}`}
              onClick={() => setSlideIdx(idx)}
              className={cn(
                "h-1.5 cursor-pointer rounded-full transition-all",
                idx === safeSlideIdx ? "w-5 bg-white" : "w-1.5 bg-white/35 hover:bg-white/55",
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function LastActivityAndContestsRow({
  enrolledCourses,
  suggestedCourses = [],
  progressPercent = 0,
  contests,
  isCoursesLoading,
  isContestsLoading,
}: LastActivityAndContestsRowProps) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
      <div className="lg:col-span-8">
        <LastActivityCard
          enrolledCourses={enrolledCourses}
          suggestedCourses={suggestedCourses}
          progressPercent={progressPercent}
          isCoursesLoading={isCoursesLoading}
        />
      </div>
      <div className="lg:col-span-4">
        <ContestsForYouCard
          contests={contests}
          isContestsLoading={isContestsLoading}
        />
      </div>
    </div>
  );
}
