"use client";

import { FaClipboardCheck } from "react-icons/fa6";
import { SiPostgresql, SiPython } from "react-icons/si";
import type { ComponentType } from "react";
import { comingSoon } from "@/lib/coming-soon";
import { cn } from "@/lib/utils";

export interface SkillTestItem {
  id: string;
  title: string;
  topics: string;
  skill: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  durationMinutes: number;
  questionsCount: number;
  xpReward: number;
  bestScore?: number;
  status: "ready" | "in_progress" | "retake";
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  iconBg: string;
  iconColor: string;
  glowRgba: string;
}

const MOCK_SKILL_TESTS: SkillTestItem[] = [
  {
    id: "skill-test-sql",
    title: "SQL & Data Modeling",
    topics: "Joins, window functions, star schema & indexing",
    skill: "SQL",
    difficulty: "Intermediate",
    durationMinutes: 30,
    questionsCount: 20,
    xpReward: 120,
    status: "ready",
    icon: SiPostgresql,
    iconBg: "#E6F4EF",
    iconColor: "#0F7A5F",
    glowRgba: "rgba(15, 122, 95, 0.09)",
  },
  {
    id: "skill-test-python",
    title: "Python Fundamentals",
    topics: "Data types, loops, functions & list comprehensions",
    skill: "Python",
    difficulty: "Beginner",
    durationMinutes: 25,
    questionsCount: 15,
    xpReward: 80,
    bestScore: 80,
    status: "retake",
    icon: SiPython,
    iconBg: "#FEF3C7",
    iconColor: "#A16207",
    glowRgba: "rgba(217, 155, 20, 0.11)",
  },
];

function getStatusMeta(test: SkillTestItem) {
  if (test.status === "in_progress") {
    return {
      label: "In progress",
      labelClass: "bg-[#FFF9E6] text-[#8A6708] border-[#F5DF9C]",
      cta: "Resume",
      ctaClass:
        "bg-[var(--dash-primary)] text-white hover:bg-[var(--dash-primary-hover)] shadow-xs",
    };
  }
  if (test.status === "retake") {
    return {
      label: test.bestScore != null ? `Best ${test.bestScore}%` : "Retake",
      labelClass:
        "bg-[var(--dash-bg)] text-[var(--dash-text)] border-[var(--dash-border)]",
      cta: "Retake",
      ctaClass:
        "border border-[var(--dash-primary)]/35 bg-white text-[var(--dash-primary)] hover:bg-[var(--dash-primary-soft)]",
    };
  }
  return {
    label: "Recommended",
    labelClass:
      "bg-[var(--dash-primary-soft)] text-[var(--dash-primary)] border-[var(--dash-primary)]/20",
    cta: "Start test",
    ctaClass:
      "bg-[var(--dash-primary)] text-white hover:bg-[var(--dash-primary-hover)] shadow-xs",
  };
}

interface TestYourselfSectionProps {
  tests?: SkillTestItem[];
}

export function TestYourselfSection({
  tests = MOCK_SKILL_TESTS,
}: TestYourselfSectionProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="m-0 flex items-center gap-2 text-[18px] font-bold tracking-tight text-[var(--dash-text)]">
          <FaClipboardCheck
            className="size-[17px] shrink-0 text-[var(--dash-primary)]"
            aria-hidden="true"
          />
          <span className="leading-none">Test yourself</span>
        </h2>
        <button
          type="button"
          onClick={() => comingSoon("Skill tests")}
          className="cursor-pointer text-xs font-semibold text-[var(--dash-primary)] underline underline-offset-2 transition-colors hover:text-[var(--dash-primary-hover)]"
        >
          View all tests
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {tests.slice(0, 2).map((test) => {
          const Icon = test.icon;
          const status = getStatusMeta(test);

          return (
            <div
              key={test.id}
              className="group flex flex-col justify-between gap-4 overflow-hidden rounded-lg bg-white p-5 shadow-xs transition-all duration-150 hover:shadow-sm"
              style={{
                backgroundImage: `radial-gradient(circle at top left, ${test.glowRgba}, transparent 48%)`,
              }}
            >
              {/* Top: Skill Logo + Title + Focus Topics */}
              <div className="flex items-start gap-3.5">
                <div
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg shadow-2xs"
                  style={{ backgroundColor: test.iconBg, color: test.iconColor }}
                >
                  <Icon className="size-5" aria-hidden={true} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="m-0 truncate text-[15px] font-bold leading-snug text-[var(--dash-text)] transition-colors group-hover:text-[var(--dash-primary)]">
                      {test.title}
                    </h3>
                    <span className="shrink-0 text-[11px] font-semibold text-[var(--dash-text-muted)]">
                      +{test.xpReward} XP
                    </span>
                  </div>

                  <p className="m-0 mt-1 line-clamp-1 text-[12.5px] text-[var(--dash-text-muted)]">
                    {test.topics}
                  </p>

                  <div className="mt-1.5 text-[11.5px] font-medium text-[var(--dash-text-muted)]/90">
                    {test.difficulty} · {test.durationMinutes} min · {test.questionsCount} Qs
                  </div>
                </div>
              </div>

              {/* Bottom: Status Pill + Differentiated CTA */}
              <div className="flex items-center justify-between gap-3 border-t border-[var(--dash-border-subtle)] pt-3.5">
                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                    status.labelClass,
                  )}
                >
                  {status.label}
                </span>

                <button
                  type="button"
                  onClick={() => comingSoon(`${test.title} skill test`)}
                  className={cn(
                    "inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-md px-4 text-[12.5px] font-semibold transition-colors",
                    status.ctaClass,
                  )}
                >
                  {status.cta}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
