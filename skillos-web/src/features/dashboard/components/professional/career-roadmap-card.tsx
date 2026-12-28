"use client";

import { useMemo, useState } from "react";
import type { ComponentType } from "react";
import Link from "next/link";
import { Atom, BookOpen, Cloud, Cpu, Database, FlaskConical, Layers } from "lucide-react";
import {
  SiApacheairflow,
  SiApachespark,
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
  SiSnowflake,
  SiTypescript,
} from "react-icons/si";
import { FaAws, FaGraduationCap, FaJava, FaRocket } from "react-icons/fa6";
import { COURSES_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { CareerRoadmapDto } from "@/services/career-roadmaps-api";
import type { UniversityCourseSummaryDto } from "@/services/courses-api";
import type { SkillProficiency } from "../../types/professional-dashboard";

type RoadmapViewMode = "curriculum" | "career";

interface CareerRoadmapCardProps {
  goalLabel?: string;
  roadmap?: CareerRoadmapDto | null;
  isLoading?: boolean;
  skills: SkillProficiency[];
  isUniversityStudent?: boolean;
  universityCourses?: UniversityCourseSummaryDto[];
  isUniversityLoading?: boolean;
  programName?: string | null;
}

interface ComputedStage {
  key: string;
  order: number;
  name: string;
  shortLabel?: string;
  description?: string | null;
  percentage: number;
  status: "done" | "current" | "upcoming";
  ctaHref: string;
}

const FALLBACK_STAGES = [
  { name: "DSA", keywords: ["dsa", "algorithms", "data structures"] },
  { name: "Web & APIs", keywords: ["web", "api", "rest", "frontend", "backend"] },
  { name: "Databases", keywords: ["database", "sql", "postgres", "mongodb"] },
  { name: "System Design", keywords: ["system design", "architecture", "microservices"] },
  { name: "Cloud & DevOps", keywords: ["cloud", "devops", "docker", "kubernetes", "aws", "azure"] },
] as const;

function buildStageHref(ctaHref?: string | null, searchQuery?: string | null): string {
  if (ctaHref?.trim()) return ctaHref.trim();
  const q = searchQuery?.trim();
  return q ? `${COURSES_PATH}?q=${encodeURIComponent(q)}` : COURSES_PATH;
}

function normalizeSkillToken(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesWholeWord(haystack: string, needle: string): boolean {
  if (!needle) return false;
  const pattern = new RegExp(`(?:^|[^a-z0-9+#])${escapeRegExp(needle)}(?:$|[^a-z0-9+#])`, "i");
  return pattern.test(haystack);
}

function matchSkillPercentage(
  stageName: string,
  keywords: string[],
  skills: SkillProficiency[],
): number {
  const candidates = [stageName, ...keywords]
    .map(normalizeSkillToken)
    .filter((k) => k.length > 0);
  let best = 0;

  for (const s of skills) {
    const skillName = normalizeSkillToken(s.skill);
    if (!skillName) continue;
    const matched = candidates.some(
      (kw) => skillName === kw || matchesWholeWord(skillName, kw) || matchesWholeWord(kw, skillName),
    );
    if (matched && s.percentage > best) {
      best = s.percentage;
    }
  }

  return best;
}

type LogoIcon = ComponentType<{ className?: string; "aria-hidden"?: boolean }>;

interface StageLogoConfig {
  icon: LogoIcon;
  bg: string;
  color: string;
  keywords: string[];
}

const STAGE_LOGOS: StageLogoConfig[] = [
  { icon: SiPostgresql, bg: "#E6F4EF", color: "#0F7A5F", keywords: ["sql", "postgres", "postgresql", "mysql", "modeling", "database", "mongodb", "redis"] },
  { icon: SiApachespark, bg: "#FFEDD5", color: "#C2410C", keywords: ["pyspark", "spark", "big data", "databricks"] },
  { icon: SiPython, bg: "#FEF3C7", color: "#A16207", keywords: ["python", "etl", "django", "flask", "fastapi", "pandas"] },
  { icon: SiSnowflake, bg: "#E0F2FE", color: "#0284C7", keywords: ["warehouse", "warehousing", "snowflake", "bigquery", "redshift"] },
  { icon: SiApacheairflow, bg: "#E0E7FF", color: "#3730A3", keywords: ["orchestration", "airflow", "pipeline", "dag"] },
  { icon: SiKubernetes, bg: "#E0E7FF", color: "#3730A3", keywords: ["kubernetes", "k8s"] },
  { icon: SiDocker, bg: "#E0F2FE", color: "#0369A1", keywords: ["docker", "container"] },
  { icon: FaAws, bg: "#FFEDD5", color: "#C2410C", keywords: ["aws", "azure", "gcp", "cloud", "devops", "terraform"] },
  { icon: SiReact, bg: "#E0F2FE", color: "#0284C7", keywords: ["react", "frontend"] },
  { icon: SiNextdotjs, bg: "#E2E8F0", color: "#0F172A", keywords: ["next.js", "nextjs"] },
  { icon: SiTypescript, bg: "#DBEAFE", color: "#1E40AF", keywords: ["typescript"] },
  { icon: SiNodedotjs, bg: "#DCFCE7", color: "#15803D", keywords: ["node.js", "nodejs", "express", "backend"] },
  { icon: SiJavascript, bg: "#FEF9C3", color: "#854D0E", keywords: ["javascript", "web"] },
  { icon: FaJava, bg: "#FFEDD5", color: "#9A3412", keywords: ["java", "spring"] },
  { icon: SiCplusplus, bg: "#DBEAFE", color: "#1E40AF", keywords: ["c++", "cpp", "dsa", "algorithm"] },
  { icon: SiGo, bg: "#CFFAFE", color: "#0E7490", keywords: ["golang", "go lang"] },
  { icon: SiRust, bg: "#FFEDD5", color: "#7C2D12", keywords: ["rust"] },
  { icon: Database, bg: "#E6F4EF", color: "#0F7A5F", keywords: ["data"] },
  { icon: Cloud, bg: "#E0E7FF", color: "#3730A3", keywords: ["infra"] },
];

function getStageLogo(name: string, description?: string | null): StageLogoConfig {
  const haystack = normalizeSkillToken(`${name} ${description ?? ""}`);
  for (const cfg of STAGE_LOGOS) {
    if (cfg.keywords.some((kw) => haystack.includes(kw))) {
      return cfg;
    }
  }
  return { icon: Layers, bg: "#E6F4EF", color: "#0F7A5F", keywords: [] };
}

function getCurriculumLogo(title: string): StageLogoConfig {
  const hay = title.toLowerCase();
  if (hay.includes("lab")) {
    return { icon: FlaskConical, bg: "#E6F4EF", color: "#0F7A5F", keywords: [] };
  }
  if (hay.includes("physics") || hay.includes("semiconductor") || hay.includes("chemistry")) {
    return { icon: Atom, bg: "#E0E7FF", color: "#3730A3", keywords: [] };
  }
  if (hay.includes("electrical") || hay.includes("electronic") || hay.includes("circuit")) {
    return { icon: Cpu, bg: "#FEF3C7", color: "#A16207", keywords: [] };
  }
  if (hay.includes("math") || hay.includes("calculus") || hay.includes("algebra")) {
    return { icon: Layers, bg: "#DBEAFE", color: "#1E40AF", keywords: [] };
  }
  return { icon: BookOpen, bg: "#E6F4EF", color: "#0F7A5F", keywords: [] };
}

export function CareerRoadmapCard({
  goalLabel,
  roadmap,
  isLoading = false,
  skills,
  isUniversityStudent = false,
  universityCourses = [],
  isUniversityLoading = false,
  programName,
}: CareerRoadmapCardProps) {
  const hasCurriculum = isUniversityStudent && universityCourses.length > 0;
  const activeMode: RoadmapViewMode = hasCurriculum ? "curriculum" : "career";

  const { curriculumStages, activeSemester } = useMemo(() => {
    if (!hasCurriculum) {
      return { curriculumStages: [] as ComputedStage[], activeSemester: 0 };
    }
    const sorted = [...universityCourses].sort((a, b) => {
      const semA = a.semester > 0 ? a.semester : Number.MAX_SAFE_INTEGER;
      const semB = b.semester > 0 ? b.semester : Number.MAX_SAFE_INTEGER;
      if (semA !== semB) return semA - semB;
      return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
    });
    const firstSem = sorted[0]?.semester > 0 ? sorted[0].semester : 1;
    const semCourses = sorted.filter((c) =>
      c.semester > 0 ? c.semester === firstSem : true,
    );

    const mapped = semCourses.map((c, idx) => {
      const descParts = [
        c.courseCode || null,
        c.credits != null && c.credits > 0
          ? `${c.credits} ${c.credits === 1 ? "credit" : "credits"}`
          : null,
        c.totalLessons > 0
          ? `${c.totalLessons} ${c.totalLessons === 1 ? "lesson" : "lessons"}`
          : null,
      ].filter(Boolean);

      return {
        key: `uni-${c.id}`,
        order: idx + 1,
        name: c.title,
        shortLabel: c.courseCode || c.title,
        description: descParts.join(" · ") || null,
        percentage: matchSkillPercentage(c.title, [c.category ?? "", c.courseCode ?? ""], skills),
        ctaHref: c.slug ? `${COURSES_PATH}/${encodeURIComponent(c.slug)}` : COURSES_PATH,
      };
    });

    const firstIncompleteIdx = mapped.findIndex((s) => s.percentage < 100);
    const currentIdx = firstIncompleteIdx === -1 ? mapped.length - 1 : firstIncompleteIdx;

    return {
      activeSemester: firstSem,
      curriculumStages: mapped.map((stage, idx) => ({
        ...stage,
        status:
          stage.percentage >= 100
            ? ("done" as const)
            : idx === currentIdx
              ? ("current" as const)
              : ("upcoming" as const),
      })),
    };
  }, [hasCurriculum, universityCourses, skills]);

  const careerStages: ComputedStage[] = useMemo(() => {
    const rawStages =
      roadmap && roadmap.stages.length > 0
        ? roadmap.stages.map((s) => ({
            key: s.id,
            order: s.order,
            name: s.name,
            description: s.description,
            keywords: s.skillKeywords ?? [],
            ctaHref: buildStageHref(s.ctaHref, s.searchQuery ?? s.name),
          }))
        : FALLBACK_STAGES.map((s, idx) => ({
            key: `fallback-${idx}`,
            order: idx + 1,
            name: s.name,
            description: null,
            keywords: [...s.keywords],
            ctaHref: buildStageHref(null, s.name),
          }));

    const mapped = rawStages.map((stage) => ({
      ...stage,
      percentage: matchSkillPercentage(stage.name, stage.keywords, skills),
    }));

    const firstIncompleteIdx = mapped.findIndex((s) => s.percentage < 100);
    const activeIdx = firstIncompleteIdx === -1 ? mapped.length - 1 : firstIncompleteIdx;

    return mapped.map((stage, idx) => ({
      key: stage.key,
      order: stage.order,
      name: stage.name,
      description: stage.description,
      percentage: stage.percentage,
      ctaHref: stage.ctaHref,
      status:
        stage.percentage >= 100
          ? ("done" as const)
          : idx === activeIdx
            ? ("current" as const)
            : ("upcoming" as const),
    }));
  }, [roadmap, skills]);

  const stages = activeMode === "curriculum" ? curriculumStages : careerStages;
  const activeLoading = activeMode === "curriculum" ? isUniversityLoading : isLoading;

  const completedCount = stages.filter((s) => s.status === "done").length;
  const activeIdx = Math.max(
    0,
    stages.findIndex((s) => s.status === "current"),
  );
  const [selectedStageKey, setSelectedStageKey] = useState<string | null>(null);
  const selectedIdx = useMemo(() => {
    if (!selectedStageKey) return activeIdx;
    const found = stages.findIndex((s) => s.key === selectedStageKey);
    return found === -1 ? activeIdx : found;
  }, [selectedStageKey, stages, activeIdx]);
  const selectedStage = stages[selectedIdx];
  const progressPct =
    stages.length > 0 ? Math.round((completedCount / stages.length) * 100) : 0;

  const shortGoal = goalLabel?.split("(")[0]?.trim() || goalLabel?.trim() || "";
  const heading =
    activeMode === "curriculum"
      ? `${programName?.trim() || "University curriculum"} · Sem ${activeSemester}`
      : roadmap?.title?.trim() ||
        (shortGoal ? `${shortGoal} roadmap` : "Your learning roadmap");

  const isCurrent = selectedStage?.status === "current";
  const isDone = selectedStage?.status === "done";
  const ctaText = isCurrent ? "Resume" : isDone ? "Review" : "Start";

  return (
    <div className="flex flex-col gap-3">
      <h2 className="m-0 flex items-center gap-2 text-[18px] font-bold tracking-tight text-[var(--dash-text)]">
        {activeMode === "curriculum" ? (
          <FaGraduationCap className="size-[19px] shrink-0 text-[var(--dash-primary)]" aria-hidden="true" />
        ) : (
          <FaRocket className="size-[17px] shrink-0 text-[var(--dash-primary)]" aria-hidden="true" />
        )}
        <span className="leading-none">
          {activeMode === "curriculum" ? "Your degree roadmap" : "Your career roadmap"}
        </span>
      </h2>

      <div className="rounded-lg bg-white p-5 shadow-xs">
      {activeLoading ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="size-10 animate-pulse rounded-lg bg-[var(--dash-bg)]" />
              <div className="space-y-1.5">
                <div className="h-5 w-40 animate-pulse rounded bg-[var(--dash-bg)]" />
                <div className="h-3.5 w-48 animate-pulse rounded bg-[var(--dash-bg)]" />
              </div>
            </div>
            <div className="h-10 w-24 animate-pulse rounded-lg bg-[var(--dash-bg)]" />
          </div>
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-1.5 animate-pulse rounded-full bg-[var(--dash-bg)]" />
            ))}
          </div>
        </div>
      ) : selectedStage ? (
        <>
          {/* Top Row: Stage Logo + Heading/Meta + Resume CTA */}
          {(() => {
            const logo =
              activeMode === "curriculum"
                ? getCurriculumLogo(selectedStage.name)
                : getStageLogo(selectedStage.name, selectedStage.description);
            const Logo = logo.icon;
            return (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="flex min-w-0 items-center gap-3.5">
                  {activeMode !== "curriculum" && (
                    <div
                      className="flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors"
                      style={{ backgroundColor: logo.bg, color: logo.color }}
                    >
                      <Logo className="size-5" aria-hidden={true} />
                    </div>
                  )}

                  <div className="min-w-0">
                    <h2 className="m-0 truncate text-[19px] font-bold leading-tight tracking-tight text-[var(--dash-text)]">
                      {selectedStage.name}
                    </h2>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12.5px] font-medium text-[var(--dash-text-muted)]">
                      <span>{heading}</span>
                      {activeMode === "curriculum" && selectedStage.description ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{selectedStage.description}</span>
                        </>
                      ) : (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            Stage {selectedIdx + 1} of {stages.length}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[var(--dash-primary)]">
                            {progressPct}% done
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <Link
                  href={selectedStage.ctaHref}
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-[var(--dash-primary)] px-6 text-[13.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[var(--dash-primary-hover)]"
                >
                  {ctaText}
                </Link>
              </div>
            );
          })()}

          {/* Bottom Row: Single-Line Interactive Stage Bars */}
          <div
            className="mt-4 grid gap-2"
            style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }}
            role="tablist"
            aria-label="Roadmap stages"
          >
            {stages.map((stage, idx) => {
              const isSelected = idx === selectedIdx;
              const isCompleted = stage.status === "done";
              const segPct = Math.min(100, Math.max(0, stage.percentage));
              const stageLogo =
                activeMode === "curriculum"
                  ? getCurriculumLogo(stage.name)
                  : getStageLogo(stage.name, stage.description);
              const StageIcon = stageLogo.icon;
              const labelText =
                activeMode === "curriculum" ? (stage.shortLabel ?? stage.name) : stage.name;

              return (
                <button
                  key={stage.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={`Stage ${idx + 1}: ${stage.name}`}
                  title={`${idx + 1}. ${stage.name} (${segPct}%)${stage.description ? ` — ${stage.description}` : ""}`}
                  onClick={() => setSelectedStageKey(stage.key)}
                  className="group flex min-w-0 cursor-pointer flex-col gap-1.5 text-left focus-visible:outline-none"
                >
                  {/* Single Segmented Bar showing actual progress fill */}
                  <div
                    className={cn(
                      "h-1.5 w-full overflow-hidden rounded-full transition-colors",
                      isSelected
                        ? "bg-[var(--dash-primary-soft)]"
                        : "bg-[var(--dash-border-subtle)] group-hover:bg-[var(--dash-border)]",
                    )}
                  >
                    <div
                      className={cn(
                        "h-full rounded-full bg-[var(--dash-primary)] transition-all duration-500",
                        isSelected && "min-w-[8px]",
                        !isSelected && !isCompleted && "opacity-55",
                      )}
                      style={{
                        width: isCompleted ? "100%" : `${segPct}%`,
                      }}
                    />
                  </div>

                  {/* Compact Stage Label (+ mini icon in Career mode, percentage on active stage) */}
                  <div className="flex min-w-0 items-center gap-1">
                    {activeMode !== "curriculum" && (
                      <StageIcon
                        className={cn(
                          "size-3 shrink-0 transition-colors",
                          isSelected || isCompleted
                            ? "text-[var(--dash-primary)]"
                            : "text-[var(--dash-text-muted)]/70 group-hover:text-[var(--dash-text)]",
                        )}
                        aria-hidden={true}
                      />
                    )}
                    <span
                      className={cn(
                        "truncate text-[10.5px] font-medium transition-colors",
                        isSelected
                          ? "font-semibold text-[var(--dash-text)]"
                          : "text-[var(--dash-text-muted)] group-hover:text-[var(--dash-text)]",
                      )}
                    >
                      {labelText}
                    </span>
                    {isSelected && (
                      <span className="ml-auto shrink-0 text-[10px] font-semibold text-[var(--dash-primary)]">
                        {segPct}%
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      ) : null}
      </div>
    </div>
  );
}
