"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { COURSES_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { CareerRoadmapDto } from "@/services/career-roadmaps-api";
import type { SkillProficiency } from "../../types/professional-dashboard";

interface CareerRoadmapCardProps {
  goalLabel?: string;
  roadmap?: CareerRoadmapDto | null;
  isLoading?: boolean;
  skills: SkillProficiency[];
}

interface ComputedStage {
  key: string;
  order: number;
  name: string;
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

export function CareerRoadmapCard({
  goalLabel,
  roadmap,
  isLoading = false,
  skills,
}: CareerRoadmapCardProps) {
  const stages: ComputedStage[] = useMemo(() => {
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

  const completedCount = stages.filter((s) => s.status === "done").length;
  const activeIdx = Math.max(
    0,
    stages.findIndex((s) => s.status === "current"),
  );
  const activeStage = stages[activeIdx];
  const otherStages = stages
    .map((stage, idx) => ({
      stage,
      number: idx + 1,
      prevName: idx > 0 ? stages[idx - 1].name : null,
    }))
    .filter((_, idx) => idx !== activeIdx);

  // Clean short goal name (e.g. "Data Engineer (PySpark / SQL / Big Data)" -> "Data Engineer")
  const shortGoal = goalLabel?.split("(")[0]?.trim() || goalLabel?.trim() || "";
  const heading =
    roadmap?.title?.trim() ||
    (shortGoal ? `${shortGoal} roadmap` : "Your learning roadmap");

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5 sm:px-6">
        <h2 className="m-0 text-[16px] font-bold tracking-tight text-[#0D1538]">
          {heading}
        </h2>
        <span className="text-xs font-medium text-[#64748B] tabular-nums">
          {isLoading ? "Loading..." : `${completedCount} of ${stages.length} complete`}
        </span>
      </div>

      {/* Split Body: Left Featured Active Stage + Right Ordered List */}
      <div className="grid flex-1 grid-cols-1 sm:grid-cols-12">
        {/* Left Deep Indigo/Violet Stage Spotlight */}
        <div className="flex flex-col justify-between gap-5 bg-gradient-to-br from-[#2B1259] via-[#2F115B] to-[#1D1546] p-5 text-white sm:col-span-5 sm:p-6">
          <div className="space-y-2.5">
            <span className="block text-xs font-medium text-white/80">
              Stage {activeIdx + 1}, you are here
            </span>
            <div className="text-[32px] font-bold leading-tight tracking-tight text-white sm:text-[36px]">
              {activeStage.name}
            </div>
            <p className="m-0 pt-1 text-xs leading-relaxed text-white/80">
              {activeStage.description?.trim() ||
                `${activeIdx === 0 ? "Your first stage" : "Your next stage"}${
                  shortGoal ? ` towards ${shortGoal}.` : " on your roadmap."
                }`}
            </p>
          </div>

          <div>
            <Link
              href={activeStage.ctaHref}
              className="inline-flex h-9 items-center justify-center rounded-md bg-[#F5C451] px-5 text-xs font-semibold text-[#1A1230] shadow-xs transition-colors hover:bg-[#eab53c]"
            >
              Start {activeStage.name}
            </Link>
          </div>
        </div>

        {/* Right Remaining Stages List */}
        <div className="flex flex-col justify-center divide-y divide-[#E2E8F0] bg-white px-5 sm:col-span-7 sm:px-6">
          {otherStages.map(({ stage, number, prevName }) => {
            const isDone = stage.status === "done";
            return (
              <div
                key={stage.key}
                className="flex flex-1 items-center justify-between gap-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <span className="flex w-4 shrink-0 items-center justify-center text-xs font-medium text-[#64748B] tabular-nums">
                    {isDone ? (
                      <span className="flex size-4 items-center justify-center rounded-full bg-[#10B981] text-white">
                        <Check className="size-2.5" strokeWidth={3} aria-hidden="true" />
                      </span>
                    ) : (
                      number
                    )}
                  </span>
                  <span className="truncate text-[13.5px] font-semibold text-[#0D1538]">
                    {stage.name}
                  </span>
                </div>

                <span
                  className={cn(
                    "shrink-0 text-xs",
                    isDone ? "font-medium text-[#0F7657]" : "text-[#64748B]",
                  )}
                >
                  {isDone
                    ? "Completed"
                    : prevName
                      ? `After ${prevName}`
                      : "Up next"}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
