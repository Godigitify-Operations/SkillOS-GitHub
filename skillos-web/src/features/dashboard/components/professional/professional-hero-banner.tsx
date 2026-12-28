"use client";

import Link from "next/link";
import { ChevronDown, Settings2, Sparkles } from "lucide-react";
import { ONBOARDING_PATH, STUDENT_SETTINGS_PATH } from "@/lib/routes";
import type { CareerGoal, ReadinessScore } from "../../types/professional-dashboard";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface Props {
  learnerName: string;
  careerGoals: CareerGoal[];
  selectedGoalId: string;
  onGoalChange?: (goalId: string) => void;
  readinessScore: ReadinessScore;
  isUniversityStudent?: boolean;
  programName?: string | null;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  return hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
}

function formatGreetingName(name?: string | null): string {
  if (!name?.trim()) return "Learner";
  const trimmed = name.trim();
  const toTitleCase = (word: string) =>
    word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  if (trimmed.includes("@")) {
    const localPart = trimmed.split("@")[0];
    const firstWord = localPart.split(/[._-]/)[0];
    if (firstWord) return toTitleCase(firstWord);
  }
  const first = trimmed.split(/\s+/)[0];
  if (first) {
    return first === first.toUpperCase() && first.length > 1
      ? toTitleCase(first)
      : first.charAt(0).toUpperCase() + first.slice(1);
  }
  return trimmed;
}

function formatGoalLabel(label: string): { role: string; skills: string | null } {
  const match = label.match(/^([^(]+)\(([^)]+)\)\s*$/);
  if (!match) return { role: label.trim(), skills: null };
  const role = match[1].trim();
  const skills = match[2]
    .split("/")
    .map((s) => s.trim())
    .filter(Boolean)
    .join(", ");
  return { role, skills: skills || null };
}

export function ProfessionalHeroBanner({
  learnerName,
  careerGoals,
  selectedGoalId,
  onGoalChange,
  readinessScore,
  isUniversityStudent = false,
  programName,
}: Props) {
  const greeting = getGreeting();
  const displayName = formatGreetingName(learnerName);

  const currentGoal =
    careerGoals.find(
      (g) => g.id === selectedGoalId || g.label.toLowerCase() === selectedGoalId.toLowerCase()
    ) || careerGoals[0];

  const clampedReadiness = Math.min(100, Math.max(0, readinessScore.percentage));
  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCircumference * (1 - clampedReadiness / 100);

  return (
    <div className="relative overflow-hidden rounded-lg bg-gradient-to-br from-[var(--dash-banner-from)] to-[var(--dash-banner-to)] px-6 py-7 text-white shadow-sm sm:px-8 sm:py-8">
      {/* Atmospheric emerald glow & subtly varied architectural grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-8 size-72 rounded-full bg-[#34D399]/16 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-[#0F7A5F]/22 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          maskImage:
            "radial-gradient(ellipse 75% 120% at 78% 50%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 75% 120% at 78% 50%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)",
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        {/* Subtly shaded accent tiles */}
        <div className="absolute top-[44px] right-[176px] size-[44px] bg-[#34D399]/[0.07]" />
        <div className="absolute top-[88px] right-[264px] size-[44px] bg-white/[0.045]" />
        <div className="absolute top-[0px] right-[308px] size-[44px] bg-[#FFD45C]/[0.06]" />
        <div className="absolute top-[132px] right-[132px] size-[44px] bg-white/[0.035]" />
        <div className="absolute top-[88px] right-[44px] size-[44px] bg-[#34D399]/[0.055]" />
      </div>

      <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: Greeting, goal summary, and action button */}
        <div className="min-w-0 max-w-xl space-y-4">
          <div className="space-y-2">
            <h1
              suppressHydrationWarning
              className="m-0 text-2xl font-bold tracking-tight text-white sm:text-[32px] sm:leading-[1.15]"
            >
              Good {greeting}, {displayName}
            </h1>
            {(() => {
              if (isUniversityStudent) {
                return (
                  <p className="m-0 text-sm font-normal text-slate-300 sm:text-[15px]">
                    Academic program:{" "}
                    <span className="font-semibold text-white">
                      {programName?.trim() || "Enrolled Student"}
                    </span>
                  </p>
                );
              }
              if (!currentGoal?.label) {
                return (
                  <p className="m-0 text-sm font-normal text-slate-300 sm:text-[15px]">
                    Keep building, one skill at a time.
                  </p>
                );
              }
              const { role, skills } = formatGoalLabel(currentGoal.label);
              return (
                <p className="m-0 text-sm font-normal text-slate-300 sm:text-[15px]">
                  You&apos;re working towards{" "}
                  <span className="font-medium text-white">{role}</span>
                  {skills ? `: ${skills}.` : "."}
                </p>
              );
            })()}
          </div>

          {!isUniversityStudent && (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger
                className="group inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-white px-5 text-[13px] font-semibold text-[var(--dash-primary)] shadow-xs transition-colors hover:bg-[var(--dash-primary-soft)] focus-visible:outline-none"
                aria-label="Change career goal"
              >
                <span>Change career goal</span>
                <ChevronDown className="size-3.5 shrink-0 opacity-75 transition-transform duration-200 group-data-[popup-open]:rotate-180 group-data-[state=open]:rotate-180" />
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="start"
                side="bottom"
                sideOffset={8}
                className="z-50 min-w-[280px] max-w-md w-auto max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 text-slate-800 shadow-xl"
              >
                {careerGoals.length > 1 && (
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Your Selected Goals
                  </div>
                )}
                {careerGoals.length === 0 ? (
                  <DropdownMenuItem
                    render={<Link href={ONBOARDING_PATH} />}
                    className="block w-full cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold text-[#3445CA]"
                  >
                    Set your career goal in onboarding →
                  </DropdownMenuItem>
                ) : (
                  <>
                    {careerGoals.map((goal) => {
                      const isSelected =
                        goal.id === selectedGoalId ||
                        goal.label.toLowerCase() === (currentGoal?.label || "").toLowerCase();
                      return (
                        <DropdownMenuItem
                          key={goal.id}
                          onClick={() => onGoalChange?.(goal.id)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer",
                            isSelected
                              ? "bg-[#3445CA] text-white focus:bg-[#3445CA] focus:text-white"
                              : "hover:bg-slate-100 text-slate-700 focus:bg-slate-100 focus:text-slate-900"
                          )}
                        >
                          <span className="truncate">{goal.label}</span>
                          {isSelected && <Sparkles className="size-3.5 shrink-0 ml-2 text-amber-300" />}
                        </DropdownMenuItem>
                      );
                    })}
                    <div className="my-1 border-t border-slate-100" />
                    <DropdownMenuItem
                      render={<Link href={`${STUDENT_SETTINGS_PATH}?tab=learning`} />}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-[#3445CA] focus:bg-indigo-50 focus:text-[#3445CA]"
                    >
                      <Settings2 className="size-3.5 shrink-0" />
                      <span>Manage career goals</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* Right: Circular Readiness Ring */}
        <div className="relative flex size-[116px] shrink-0 items-center justify-center self-start sm:self-center">
          <svg
            viewBox="0 0 112 112"
            className="size-full -rotate-90"
            aria-label={`Readiness score ${clampedReadiness} percent`}
          >
            <circle
              cx="56"
              cy="56"
              r={ringRadius}
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="7"
            />
            <circle
              cx="56"
              cy="56"
              r={ringRadius}
              fill="none"
              stroke="var(--dash-accent)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[24px] font-bold leading-none tracking-tight text-white tabular-nums">
              {clampedReadiness}%
            </span>
            <span className="mt-1 text-[11px] font-medium text-slate-300">
              readiness
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
