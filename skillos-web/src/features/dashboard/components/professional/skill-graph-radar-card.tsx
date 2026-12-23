"use client";

import Image from "next/image";
import Link from "next/link";
import type { SkillProficiency } from "../../types/professional-dashboard";
import { SkillRadarChart, orderRadarSkills } from "@/components/shared/skill-radar-chart";
import { STUDENT_SKILL_PASSPORT_PATH } from "@/lib/routes";

interface Props {
  skills: SkillProficiency[];
}

/**
 * Skill Graph Radar Card
 * Clicking the card or "View Details →" opens the Skill Passport page.
 */
export function SkillGraphRadarCard({ skills }: Props) {
  const radarSkills = orderRadarSkills(skills);
  const listSkills = radarSkills;

  return (
    <div className="relative flex h-full min-h-[255px] flex-col justify-between rounded-2xl border border-[#E1E7FA] bg-white p-5 sm:p-5.5 shadow-xs transition-all hover:border-[#C7D2FE] hover:shadow-[0_6px_22px_-14px_rgba(15,23,42,0.14)]">
      {/* 1. Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative size-[30px] shrink-0">
            <Image
              src="/dashboard/skill-graph-icon.svg"
              alt="Skill Graph Icon"
              width={30}
              height={30}
              priority
              className="object-contain"
            />
          </div>

          <div>
            <h2 className="text-base font-bold text-[#0D1538]">
              Skill Graph
            </h2>
            <p className="text-xs text-[#5E6789]">
              Your current skill proficiency
            </p>
          </div>
        </div>

        <Link
          href={STUDENT_SKILL_PASSPORT_PATH}
          className="text-xs font-semibold text-[#3546CA] transition-colors hover:underline after:absolute after:inset-0 after:rounded-2xl"
        >
          View Details →
        </Link>
      </div>

      {/* 2. Main Content: Radar + Divider + Percentage List */}
      <div className="my-auto flex flex-col items-center justify-center gap-6 pt-3 sm:flex-row sm:gap-8 lg:gap-10 sm:pt-2">
        <div className="relative shrink-0">
          <SkillRadarChart skills={skills} />
        </div>

        <div className="w-full space-y-2 rounded-xl border border-[#E8EDFA] bg-[#F7F9FF] p-4 sm:w-auto sm:min-w-[190px]">
          {listSkills.map((s) => (
            <div key={s.skill} className="flex items-center justify-between gap-6 text-xs sm:text-[13px]">
              <span className="font-semibold text-[#0D1538]">{s.skill}</span>
              <span className="font-bold text-[#3546CA] tabular-nums">{s.percentage}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
