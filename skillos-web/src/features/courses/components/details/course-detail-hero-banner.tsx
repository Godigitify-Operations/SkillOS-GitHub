"use client";

import type { ComponentType, ReactNode } from "react";
import {
  Award,
  Clock,
  Flag,
  GraduationCap,
  Home,
  Layers,
  Lightbulb,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  SiDocker,
  SiGo,
  SiJavascript,
  SiKalilinux,
  SiKubernetes,
  SiLangchain,
  SiNodedotjs,
  SiPandas,
  SiPostgresql,
  SiPython,
  SiReact,
  SiRedis,
  SiRust,
  SiTypescript,
} from "react-icons/si";
import type { CourseDetailsDto } from "@/services/courses-api";
import { cn } from "@/lib/utils";

type StackIcon = ComponentType<{ className?: string; "aria-hidden"?: boolean }>;

interface HeroIconTheme {
  Icon: StackIcon;
  bg: string;
  color: string;
}

function getHeroIconTheme(course: Pick<CourseDetailsDto, "title" | "category">): HeroIconTheme {
  const haystack = `${course.title} ${course.category}`.toLowerCase();

  if (haystack.includes("python")) {
    return { Icon: SiPython, bg: "#fde068", color: "#a16b08" };
  }
  if (haystack.includes("generative ai") || haystack.includes("llm") || haystack.includes("ai")) {
    return { Icon: SiLangchain, bg: "#d1fae5", color: "#065f46" };
  }
  if (haystack.includes("pyspark") || haystack.includes("spark") || haystack.includes("data science")) {
    return { Icon: SiPandas, bg: "#e0e7ff", color: "#312e81" };
  }
  if (haystack.includes("devops") || haystack.includes("cloud") || haystack.includes("kubernetes")) {
    return { Icon: SiKubernetes, bg: "#dbeafe", color: "#1d4ed8" };
  }
  if (haystack.includes("docker")) {
    return { Icon: SiDocker, bg: "#e0f2fe", color: "#0369a1" };
  }
  if (haystack.includes("security") || haystack.includes("pentest") || haystack.includes("cyber")) {
    return { Icon: SiKalilinux, bg: "#dbeafe", color: "#1e40af" };
  }
  if (haystack.includes("system design") || haystack.includes("distributed") || haystack.includes("architecture")) {
    return { Icon: SiRedis, bg: "#fee2e2", color: "#b91c1c" };
  }
  if (haystack.includes("react") || haystack.includes("next.js") || haystack.includes("nextjs")) {
    return { Icon: SiReact, bg: "#e0f2fe", color: "#0284c7" };
  }
  if (haystack.includes("typescript")) {
    return { Icon: SiTypescript, bg: "#dbeafe", color: "#1d4ed8" };
  }
  if (haystack.includes("postgres") || haystack.includes("sql")) {
    return { Icon: SiPostgresql, bg: "#e0e7ff", color: "#1e3a8a" };
  }
  if (haystack.includes("node")) {
    return { Icon: SiNodedotjs, bg: "#dcfce7", color: "#15803d" };
  }
  if (haystack.includes("rust")) {
    return { Icon: SiRust, bg: "#ffedd5", color: "#9a3412" };
  }
  if (haystack.includes("golang") || /\bgo\b/.test(haystack)) {
    return { Icon: SiGo, bg: "#cffafe", color: "#0e7490" };
  }
  if (haystack.includes("javascript")) {
    return { Icon: SiJavascript, bg: "#fef08a", color: "#854d0e" };
  }

  return { Icon: Layers, bg: "#fde068", color: "#a16b08" };
}

function formatCompactCount(count: number): string {
  if (count >= 1000) {
    const k = count / 1000;
    return `${k.toFixed(1)}k`;
  }
  return count.toLocaleString("en-IN");
}

function formatLevelLabel(level: string): string {
  const trimmed = level.trim();
  if (!trimmed) return "";
  if (/level$/i.test(trimmed)) return trimmed;
  return `${trimmed} Level`;
}

export interface CourseDetailHeroBannerProps {
  course: CourseDetailsDto;
  modulesCount?: number;
  lessonsCount?: number;
  problemsCount?: number;
  certificationBadge?: string;
  progressPct?: number;
  showProgress?: boolean;
  metaFooter?: ReactNode;
  ctaLabel?: string;
  onCtaClick?: () => void;
  ctaDisabled?: boolean;
  actions?: ReactNode;
  className?: string;
}

export function CourseDetailHeroBanner({
  course,
  modulesCount = 0,
  lessonsCount,
  problemsCount,
  certificationBadge = "Certification Available",
  progressPct = 0,
  showProgress = true,
  metaFooter,
  ctaLabel = "Resume",
  onCtaClick,
  ctaDisabled = false,
  actions,
  className,
}: CourseDetailHeroBannerProps) {
  const isUniversity = Boolean(
    course.isUniversityCourse || (course.semester != null && course.semester > 0),
  );
  const { Icon: CourseIcon, bg: iconBg, color: iconColor } = getHeroIconTheme(course);
  const resolvedLessons = lessonsCount ?? course.totalLessons;
  const clampedProgress = Math.min(100, Math.max(0, Math.round(progressPct)));
  const showRatingBadge = !isUniversity;
  const hasNumericRating = course.averageRating > 0;
  const showCertBadge = !isUniversity && Boolean(certificationBadge);
  const showTopRow = !isUniversity || showCertBadge || showRatingBadge;
  const levelLabel = formatLevelLabel(course.difficultyLevel);

  return (
    <section
      className={cn(
        "relative flex flex-col overflow-hidden rounded-xl border border-[#0A4A3A]/40 bg-[#141C19] p-6 text-white shadow-[0_14px_32px_-20px_rgba(10,74,58,0.65)] sm:px-8 sm:py-8",
        className,
      )}
    >
      {/* Background gradient & square grid pattern (SkillOS emerald palette) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(125deg, #141C19 0%, #0A4A3A 55%, #0F7A5F 100%)",
          }}
        />
        <div
          className="absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.055) 1px, transparent 1px)",
            backgroundSize: "52px 52px",
          }}
        />
        {/* Decorative shaded grid squares */}
        <div className="absolute top-[52px] left-[312px] h-[52px] w-[52px] bg-white/[0.04]" />
        <div className="absolute top-[104px] left-[104px] h-[52px] w-[52px] bg-white/[0.03]" />
        <div className="absolute top-[104px] left-[416px] h-[52px] w-[52px] bg-white/[0.045]" />
        <div className="absolute -top-20 -right-16 h-56 w-56 rounded-full bg-[#34d399]/15 blur-3xl" />
      </div>

      {/* Top content */}
      <div className="relative z-10">
        {/* Top Row: Tech Icon Badge & Pills (hidden for university courses) */}
        {showTopRow && (
          <div className="flex flex-wrap items-start justify-between gap-3">
            {!isUniversity && (
              <div
                className="flex size-12 shrink-0 items-center justify-center rounded-xl shadow-[0_8px_18px_-6px_rgba(0,0,0,0.45)]"
                style={{ backgroundColor: iconBg, color: iconColor }}
              >
                <CourseIcon className="size-7" aria-hidden={true} />
              </div>
            )}

            {(showCertBadge || showRatingBadge) && (
              <div className="ml-auto flex flex-wrap items-center gap-2">
                {showCertBadge && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] leading-none font-semibold text-[#0F7A5F] shadow-sm">
                    <Award className="size-3.5 shrink-0 -translate-y-[1px] text-[#0F7A5F]" aria-hidden="true" />
                    <span className="leading-none">{certificationBadge}</span>
                  </span>
                )}

                {showRatingBadge && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff5d6] px-3 py-1.5 text-[12px] leading-none font-bold text-[#d97706] shadow-sm tabular-nums">
                    <Star
                      className="size-3.5 shrink-0 -translate-y-[1px] fill-[#f59e0b] text-[#f59e0b]"
                      aria-hidden="true"
                    />
                    <span className="leading-none">
                      {hasNumericRating
                        ? `${course.averageRating.toFixed(1)}${
                            course.totalRatings > 0
                              ? ` (${formatCompactCount(course.totalRatings)}+)`
                              : ""
                          }`
                        : "0.0"}
                    </span>
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Title & Subtitle */}
        <h1
          className={cn(
            "m-0 text-[22px] leading-[1.2] font-bold tracking-tight text-white sm:text-[26px]",
            showTopRow ? "mt-3" : "mt-0",
          )}
        >
          {course.title}
        </h1>

        {course.subtitle && (
          <p className="m-0 mt-1.5 max-w-[680px] text-[13.5px] leading-relaxed text-slate-200/95">
            {course.subtitle}
          </p>
        )}

        {/* Stats Row */}
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-[13px] leading-none font-medium text-slate-100">
          {resolvedLessons > 0 && (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <GraduationCap className="size-4 shrink-0 -translate-y-[1px] text-slate-300" aria-hidden="true" />
              <span className="leading-none">
                {resolvedLessons} {resolvedLessons === 1 ? "Lesson" : "Lessons"}
              </span>
            </span>
          )}

          {course.totalHours > 0 && (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="size-4 shrink-0 -translate-y-[1px] text-slate-300" aria-hidden="true" />
              <span className="leading-none">
                {course.totalHours} {course.totalHours === 1 ? "Hour" : "Hours"}
              </span>
            </span>
          )}

          {problemsCount != null && problemsCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Lightbulb className="size-4 shrink-0 -translate-y-[1px] text-slate-300" aria-hidden="true" />
              <span className="leading-none">
                {problemsCount} {problemsCount === 1 ? "Problem" : "Problems"}
              </span>
            </span>
          ) : (
            modulesCount > 0 && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Lightbulb className="size-4 shrink-0 -translate-y-[1px] text-slate-300" aria-hidden="true" />
                <span className="leading-none">
                  {modulesCount} {modulesCount === 1 ? "Module" : "Modules"}
                </span>
              </span>
            )
          )}

          {course.totalLearners > 0 && (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Users className="size-4 shrink-0 -translate-y-[1px] text-slate-300" aria-hidden="true" />
              <span className="leading-none">
                {formatCompactCount(course.totalLearners)} Learners
              </span>
            </span>
          )}

          {levelLabel && (
            <span className="inline-flex items-center gap-1.5">
              <TrendingUp className="size-4 shrink-0 -translate-y-[1px] text-slate-300" aria-hidden="true" />
              <span className="leading-none">{levelLabel}</span>
            </span>
          )}
        </div>
      </div>

      {/* Bottom Row: Progress Bar + Action Button */}
      <div className="relative z-10 mt-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
        {showProgress ? (
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3 text-[12.5px] leading-none">
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-50/95">
                <Home className="size-3.5 shrink-0 -translate-y-[1px] text-emerald-200" aria-hidden="true" />
                <span className="leading-none">Your Progress :</span>
                <span className="leading-none font-semibold text-[#6ee7b7] tabular-nums">
                  {clampedProgress}% Completed
                </span>
              </span>
              <Flag className="size-3.5 shrink-0 -translate-y-[1px] text-emerald-200" aria-hidden="true" />
            </div>
            <div
              role="progressbar"
              aria-valuenow={clampedProgress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Course progress"
              className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/20"
            >
              <div
                className="h-full rounded-full bg-[#059669] transition-all duration-300"
                style={{ width: `${clampedProgress}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="min-w-0 flex-1">{metaFooter}</div>
        )}

        {actions ? (
          <div className="shrink-0">{actions}</div>
        ) : (
          <button
            type="button"
            disabled={ctaDisabled}
            onClick={onCtaClick}
            className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center rounded-md bg-white px-8 text-[14px] font-semibold text-[#0A4A3A] shadow-sm transition-colors hover:bg-[#E6F4EF] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-75"
          >
            {ctaLabel}
          </button>
        )}
      </div>
    </section>
  );
}
