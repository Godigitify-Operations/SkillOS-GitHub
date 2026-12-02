"use client";

import Image from "next/image";
import Link from "next/link";
import { CODE_STUDIO_PATH } from "@/lib/routes";
import type { SkillProficiency } from "../../types/professional-dashboard";

interface Props {
  skills: SkillProficiency[];
}

/**
 * Skill Graph Radar Card
 * Pixel-accurate to Figma #959:283:
 * - Background: #FFF7E6 (warm soft cream)
 * - Border: #DEE3FA, borderRadius: 16px (rounded-2xl)
 * - Spiderweb icon in #FFAD00 container + "View Details →" in #3749E8
 * - Hexagonal radar visualization (Backend, DSA, APIs, Databases, Cloud, System Design)
 *   Matching exact Figma guide paths (no spoke lines or dots)
 * - Perfectly centered layout: no awkward empty void, ample margin on all sides
 * - Skill proficiency list with bold #078B3E green percentages
 */
export function SkillGraphRadarCard({ skills }: Props) {
  // Ordered skills for the radar chart (clockwise from top: Backend, DSA, APIs, Databases, Cloud, System Design)
  const radarSkills = [
    skills.find((s) => s.skill === "Backend") || { skill: "Backend", percentage: 82 },
    skills.find((s) => s.skill === "DSA") || { skill: "DSA", percentage: 76 },
    skills.find((s) => s.skill === "APIs") || { skill: "APIs", percentage: 84 },
    skills.find((s) => s.skill === "Databases") || { skill: "Databases", percentage: 80 },
    skills.find((s) => s.skill === "Cloud") || { skill: "Cloud", percentage: 60 },
    skills.find((s) => s.skill === "System Design") || { skill: "System Design", percentage: 72 },
  ];

  // List breakdown order matching Figma #959:310, 306, 314, 323, 318
  const listSkills = [
    radarSkills[1], // DSA
    radarSkills[0], // Backend
    radarSkills[2], // APIs
    radarSkills[5], // System Design
    radarSkills[3], // Databases
  ];

  // Radar geometry matching exact Figma node #959:299
  // Center: (125, 85.39), Outer radius: 76.1
  const getCoordinates = (index: number, percentage: number) => {
    const r = (percentage / 100) * 76.1;
    // 0: top (-90°), 1: top-right (-30°), 2: bottom-right (+30°), 3: bottom (+90°), 4: bottom-left (+150°), 5: top-left (+210°)
    const angle = (-90 + index * 60) * (Math.PI / 180);
    const x = 125 + r * Math.cos(angle);
    const y = 85.39 + r * Math.sin(angle);
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  };

  const polygonPoints = radarSkills
    .map((s, i) => getCoordinates(i, s.percentage))
    .join(" ");

  return (
    <div className="flex h-full min-h-[255px] flex-col justify-between rounded-2xl border border-[#DEE3FA] bg-[#FFF7E6] p-5 sm:p-5.5 shadow-xs">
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
          href={CODE_STUDIO_PATH}
          className="text-xs font-semibold text-[#3749E8] transition-colors hover:underline"
        >
          View Details →
        </Link>
      </div>

      {/* 2. Main Content: Radar + Divider + Percentage List */}
      <div className="my-auto flex flex-col items-center justify-center gap-6 pt-3 sm:flex-row sm:gap-8 lg:gap-12 sm:pt-1">
        {/* SVG Radar Chart (Exact Figma #959:299 geometry & typography) */}
        <div className="relative shrink-0">
          <svg width="250" height="180" viewBox="0 0 250 180" className="overflow-visible">
            {/* 4 Concentric Hexagon Guide Polygons from Figma */}
            <path
              d="M125 66.36L141.48 75.87V94.90L125 104.41L108.52 94.90V75.87Z"
              stroke="#D8DDF0"
              strokeWidth="1"
              fill="none"
            />
            <path
              d="M125 47.34L157.95 66.36V104.41L125 123.44L92.05 104.41V66.36Z"
              stroke="#D8DDF0"
              strokeWidth="1"
              fill="none"
            />
            <path
              d="M125 28.31L174.43 56.85V113.93L125 142.46L75.57 113.93V56.85Z"
              stroke="#D8DDF0"
              strokeWidth="1"
              fill="none"
            />
            <path
              d="M125 9.29L190.91 47.34V123.44L125 161.49L59.09 123.44V47.34Z"
              stroke="#D8DDF0"
              strokeWidth="1"
              fill="none"
            />

            {/* Filled Skill Polygon (Figma #959:304) */}
            <polygon
              points={polygonPoints}
              fill="rgba(92, 102, 255, 0.17)"
              stroke="#3749E8"
              strokeWidth="2"
            />

            {/* Labels matching Figma coordinates */}
            <text x="125" y="4" textAnchor="middle" className="fill-[#0D1538] text-[10px] sm:text-[11px] font-semibold">
              Backend
            </text>
            <text x="198" y="48" textAnchor="start" className="fill-[#0D1538] text-[10px] sm:text-[11px] font-semibold">
              DSA
            </text>
            <text x="198" y="125" textAnchor="start" className="fill-[#0D1538] text-[10px] sm:text-[11px] font-semibold">
              APIs
            </text>
            <text x="125" y="176" textAnchor="middle" className="fill-[#0D1538] text-[10px] sm:text-[11px] font-semibold">
              Databases
            </text>
            <text x="52" y="125" textAnchor="end" className="fill-[#0D1538] text-[10px] sm:text-[11px] font-semibold">
              Cloud
            </text>
            <text x="52" y="48" textAnchor="end" className="fill-[#0D1538] text-[10px] sm:text-[11px] font-semibold">
              System Design
            </text>
          </svg>
        </div>

        {/* Vertical Divider (Figma #959:290) */}
        <div className="hidden h-36 w-px bg-[#D1D1D1]/60 sm:block shrink-0" />

        {/* Skill Percentage List (Figma #959:306-325) */}
        <div className="w-full space-y-2.5 sm:w-auto sm:min-w-[155px]">
          {listSkills.map((s) => (
            <div key={s.skill} className="flex items-center justify-between text-xs sm:text-[13px] gap-8">
              <span className="font-semibold text-[#0D1538]">{s.skill}</span>
              <span className="font-bold text-[#078B3E]">{s.percentage}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
