"use client";

import Image from "next/image";
import Link from "next/link";
import { SkillRadarChart, orderRadarSkills } from "@/components/shared/skill-radar-chart";
import { COURSES_PATH } from "@/lib/routes";
import type { SkillPassportProficiencyDto } from "@/services/types/skill-passport-types";

interface PassportSkillGraphCardProps {
  skills: SkillPassportProficiencyDto[];
}

export function PassportSkillGraphCard({ skills }: PassportSkillGraphCardProps) {
  const ordered = orderRadarSkills(skills);
  const hasAnyScore = ordered.some((item) => item.percentage > 0);
  const listSkills = ordered;

  return (
    <section
      aria-label="Skill Graph"
      className="rounded-2xl border border-amber-200/80 bg-status-warning-soft p-5 sm:p-6 shadow-xs"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative size-9 shrink-0">
            <Image
              src="/dashboard/skill-graph-icon.svg"
              alt="Skill Graph Icon"
              width={36}
              height={36}
              priority
              className="object-contain"
            />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#15142E] dark:text-foreground">Skill Graph</h2>
            <p className="text-xs text-ink-secondary">
              Automatically calculated from your completed labs, assessments, and contests.
            </p>
          </div>
        </div>

        {!hasAnyScore && (
          <span className="rounded-full border border-amber-200 bg-card/80 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
            Complete labs or contests to calculate
          </span>
        )}
      </div>

      {/* Main Layout: Radar Chart + Divider + Proficiency Breakdown */}
      <div className="mt-4 grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.1fr_auto_1fr] lg:gap-10">
        <div className="flex items-center justify-center py-2">
          <SkillRadarChart
            skills={skills}
            size="expanded"
            showCenterDot
            showVertices
            showSpokes
            interactive
          />
        </div>

        <div className="hidden h-56 w-px bg-border lg:block" />

        <div className="mx-auto flex w-full max-w-sm flex-col justify-between gap-4">
          <div className="space-y-4">
            {listSkills.map((item) => (
              <div
                key={item.skill}
                className="flex items-center justify-between text-sm"
              >
                <span className="font-bold text-brand-deep">{item.skill}</span>
                <span className="font-bold text-brand-deep">{item.percentage}%</span>
              </div>
            ))}
          </div>

          <div className="pt-3 text-right">
            <Link
              href={COURSES_PATH}
              className="text-xs font-semibold text-portal-theme-blue underline underline-offset-4 transition-colors hover:text-portal-theme-blue-hover"
            >
              Explore Courses &amp; Upskill
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
