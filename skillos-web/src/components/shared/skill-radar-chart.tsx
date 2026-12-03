"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface SkillRadarAxisItem {
  skill: string;
  percentage: number;
}

interface SkillRadarChartProps {
  skills: SkillRadarAxisItem[];
  showCenterDot?: boolean;
  showVertices?: boolean;
  showSpokes?: boolean;
  interactive?: boolean;
  className?: string;
  size?: "compact" | "expanded";
}

const ORDERED_AXES = [
  { key: "DSA", x: 125, y: 4, anchor: "middle" as const },
  { key: "Web & APIs", x: 198, y: 48, anchor: "start" as const },
  { key: "Databases", x: 198, y: 125, anchor: "start" as const },
  { key: "AI & Data", x: 125, y: 176, anchor: "middle" as const },
  { key: "Cloud & DevOps", x: 52, y: 125, anchor: "end" as const },
  { key: "System Design", x: 52, y: 48, anchor: "end" as const },
];

export function orderRadarSkills(skills: SkillRadarAxisItem[]): SkillRadarAxisItem[] {
  const ordered: SkillRadarAxisItem[] = ORDERED_AXES.map((axis) => {
    const match = skills.find(
      (item) => item.skill.toLowerCase() === axis.key.toLowerCase()
    );
    return match ?? { skill: axis.key, percentage: 0 };
  });

  // Also keep any additional proficiency domains coming from DB beyond the 6 canonical axes
  const canonicalKeys = new Set(ORDERED_AXES.map((a) => a.key.toLowerCase()));
  const extras = skills.filter((item) => !canonicalKeys.has(item.skill.toLowerCase()));
  return extras.length > 0 ? [...ordered, ...extras] : ordered;
}

function getVertex(index: number, percentage: number) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const r = (clamped / 100) * 76.1;
  const angle = (-90 + index * 60) * (Math.PI / 180);
  const x = 125 + r * Math.cos(angle);
  const y = 85.39 + r * Math.sin(angle);
  return { x, y };
}

/**
 * Shared 6-axis hexagonal skill radar visualization used on both the Student Dashboard
 * and the dedicated Skill Passport page.
 */
export function SkillRadarChart({
  skills,
  showCenterDot = false,
  showVertices = false,
  showSpokes = false,
  interactive = false,
  className,
  size = "compact",
}: SkillRadarChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const ordered = orderRadarSkills(skills);
  const polygonSkills = ordered.slice(0, 6);
  const vertices = polygonSkills.map((s, i) => getVertex(i, s.percentage));
  const polygonPoints = vertices.map((v) => `${v.x.toFixed(2)},${v.y.toFixed(2)}`).join(" ");
  const hoveredAxis = hoveredIdx !== null ? polygonSkills[hoveredIdx] : null;
  const hoveredVertex = hoveredIdx !== null ? vertices[hoveredIdx] : null;

  return (
    <div className="relative flex w-full items-center justify-center">
      <svg
        viewBox="-50 -16 350 212"
        className={cn(
          "h-auto w-full select-none",
          size === "expanded" ? "max-w-[360px]" : "max-w-[260px]",
          className,
        )}
        role="img"
        aria-label="Skill proficiency radar chart"
      >
        {/* Concentric Hexagon Guide Polygons */}
        <path
          d="M125 66.36L141.48 75.87V94.90L125 104.41L108.52 94.90V75.87Z"
          className="stroke-brand-soft-20 fill-none"
          strokeWidth="1"
          strokeDasharray={showSpokes ? "2 2" : undefined}
        />
        <path
          d="M125 47.34L157.95 66.36V104.41L125 123.44L92.05 104.41V66.36Z"
          className="stroke-brand-soft-20 fill-none"
          strokeWidth="1"
          strokeDasharray={showSpokes ? "2 2" : undefined}
        />
        <path
          d="M125 28.31L174.43 56.85V113.93L125 142.46L75.57 113.93V56.85Z"
          className="stroke-brand-soft-20 fill-none"
          strokeWidth="1"
          strokeDasharray={showSpokes ? "2 2" : undefined}
        />
        <path
          d="M125 9.29L190.91 47.34V123.44L125 161.49L59.09 123.44V47.34Z"
          className={cn("stroke-brand-soft-20", showSpokes ? "fill-white/55 dark:fill-slate-900/30" : "fill-none")}
          strokeWidth="1"
        />

        {showSpokes &&
          ORDERED_AXES.map((_, idx) => {
            const outer = getVertex(idx, 100);
            return (
              <line
                key={idx}
                x1="125"
                y1="85.39"
                x2={outer.x.toFixed(2)}
                y2={outer.y.toFixed(2)}
                className="stroke-border"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
            );
          })}

        {/* Filled Skill Polygon */}
        <polygon
          points={polygonPoints}
          className="fill-brand-light/20 stroke-brand"
          strokeWidth="2"
        />

        {showCenterDot && <circle cx="125" cy="85.39" r="3.5" className="fill-brand-deep" />}

        {showVertices &&
          vertices.map((v, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={idx}
                onMouseEnter={interactive ? () => setHoveredIdx(idx) : undefined}
                onMouseLeave={interactive ? () => setHoveredIdx(null) : undefined}
                className={interactive ? "cursor-pointer" : undefined}
              >
                {interactive && (
                  <circle cx={v.x.toFixed(2)} cy={v.y.toFixed(2)} r="10" fill="transparent" />
                )}
                <circle
                  cx={v.x.toFixed(2)}
                  cy={v.y.toFixed(2)}
                  r={isHovered ? "4.5" : "2.8"}
                  className={cn(
                    "stroke-white",
                    isHovered ? "fill-brand" : "fill-portal-theme-blue"
                  )}
                  strokeWidth="1.2"
                >
                  <title>{`${polygonSkills[idx].skill}: ${polygonSkills[idx].percentage}%`}</title>
                </circle>
              </g>
            );
          })}

        {ORDERED_AXES.map((axis, idx) => (
          <text
            key={axis.key}
            x={axis.x}
            y={axis.y}
            textAnchor={axis.anchor}
            onMouseEnter={interactive ? () => setHoveredIdx(idx) : undefined}
            onMouseLeave={interactive ? () => setHoveredIdx(null) : undefined}
            className={cn(
              "text-[10px] sm:text-[11px] font-semibold transition-colors",
              hoveredIdx === idx ? "fill-portal-theme-blue" : "fill-brand-deep",
              interactive && "cursor-pointer"
            )}
          >
            {axis.key}
          </text>
        ))}

        {interactive && hoveredAxis && hoveredVertex && (() => {
          const tooltipText = `${hoveredAxis.skill}: ${hoveredAxis.percentage}%`;
          const tooltipWidth = Math.max(82, Math.round(tooltipText.length * 5.6 + 16));
          const translateX = Math.min(244 - tooltipWidth, Math.max(6, hoveredVertex.x - tooltipWidth / 2));
          const translateY = Math.max(4, hoveredVertex.y - 28);
          return (
            <g transform={`translate(${translateX}, ${translateY})`}>
              <rect
                width={tooltipWidth}
                height="20"
                rx="6"
                className="fill-brand-deep opacity-95"
              />
              <text
                x={tooltipWidth / 2}
                y="13.5"
                textAnchor="middle"
                className="fill-white text-[9px] font-bold"
              >
                {tooltipText}
              </text>
            </g>
          );
        })()}
      </svg>
    </div>
  );
}
