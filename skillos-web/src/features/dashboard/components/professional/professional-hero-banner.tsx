"use client";

import Link from "next/link";
import Image from "next/image";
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
    .join(" · ");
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

  return (
    <div className="relative w-full overflow-hidden bg-gradient-to-r from-[#2D3BA8] via-[#3A319B] to-[#4A227A] text-white shadow-[0_10px_30px_-18px_rgba(45,59,168,0.5)]">
      {/* Subtle ambient glow + delicate grid texture across the full width */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-20 h-64 w-96 rounded-full bg-indigo-400/20 blur-[90px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -bottom-16 h-64 w-96 rounded-full bg-purple-400/20 blur-[90px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* Main Banner Content (isolated overflow so floating icons never spill into streak strip) */}
      <div className="relative overflow-hidden">
        {/* Right-edge Floating Skill Icons (far right of full-width banner, subtle) */}
        <div className="pointer-events-none absolute inset-y-0 right-0 z-0 hidden xl:block w-[260px] opacity-60 select-none">
          <Image
            src="/dashboard/hero-floating-icons.svg"
            alt="Floating Skill Icons"
            fill
            priority
            className="object-contain object-right"
          />
        </div>

        <div className="relative mx-auto flex w-full max-w-[1260px] flex-col justify-center px-4 pt-10 pb-9 sm:px-6 lg:min-h-[248px] lg:pt-11 lg:pb-10">
          {/* Center-Right Learner Character flush with bottom divider, comfortable headroom */}
          <div className="pointer-events-none absolute bottom-0 left-[51%] z-10 hidden lg:block h-[212px] w-[162px] -translate-x-1/2">
            <Image
              src="/dashboard/hero-learner-man.webp"
              alt="Learner Character"
              fill
              priority
              className="object-contain object-bottom"
            />
          </div>

          <div className="relative z-20 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
            {/* Left: Greeting, goal summary, and action button */}
            <div className="max-w-xl space-y-4">
              <div className="space-y-1.5">
                <h1
                  suppressHydrationWarning
                  className="text-3xl font-bold tracking-tight text-white sm:text-[34px] lg:text-[40px] lg:leading-[1.12]"
                >
                  Good {greeting}, {displayName}
                </h1>
                {(() => {
                  if (isUniversityStudent) {
                    return (
                      <p className="m-0 text-sm font-normal text-white/85 sm:text-[15px] lg:whitespace-nowrap">
                        Academic program:{" "}
                        <span className="font-semibold text-white">
                          {programName?.trim() || "Enrolled Student"}
                        </span>
                      </p>
                    );
                  }
                  if (!currentGoal?.label) {
                    return (
                      <p className="m-0 text-sm font-normal text-white/85 sm:text-[15px]">
                        Keep building, one skill at a time.
                      </p>
                    );
                  }
                  const { role, skills } = formatGoalLabel(currentGoal.label);
                  return (
                    <p className="m-0 text-sm font-normal text-white/85 sm:text-[15px] lg:whitespace-nowrap">
                      Working towards{" "}
                      <span className="font-semibold text-white">{role}</span>
                      {skills && (
                        <>
                          <span className="mx-1.5 text-white/45">—</span>
                          <span className="text-white/80">{skills}</span>
                        </>
                      )}
                    </p>
                  );
                })()}
              </div>

              {!isUniversityStudent && (
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger
                    className="group inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-white px-5 text-xs font-semibold text-[#2E2068] shadow-sm transition-all hover:bg-indigo-50 hover:shadow-md focus-visible:outline-none"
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
                      <DropdownMenuItem className="cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold text-[#3445CA]">
                        <Link href={ONBOARDING_PATH} className="block w-full">
                          Set your career goal in onboarding →
                        </Link>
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
                        <DropdownMenuItem className="cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold text-[#3445CA] focus:bg-indigo-50 focus:text-[#3445CA]">
                          <Link
                            href={`${STUDENT_SETTINGS_PATH}?tab=learning`}
                            className="flex w-full items-center gap-2"
                          >
                            <Settings2 className="size-3.5 shrink-0" />
                            <span>Manage career goals</span>
                          </Link>
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>

            {/* Right: Readiness score bar (clear of character & floating icons) */}
            <div className="w-full max-w-[340px] shrink-0 lg:mr-4 xl:mr-28">
              <div className="flex items-end justify-between gap-4">
                <span className="pb-1 text-xs font-medium text-white/90 sm:text-[13px]">
                  Readiness score
                </span>
                <span className="text-4xl font-bold leading-none tracking-tight text-white tabular-nums sm:text-[42px]">
                  {readinessScore.percentage}%
                </span>
              </div>

              <div className="mt-2.5 h-[6px] w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-[#F5C451] transition-all duration-500"
                  style={{ width: `${clampedReadiness}%` }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-white/80 tabular-nums">
                <span>
                  {readinessScore.changePercentage !== 0
                    ? `Up ${readinessScore.changePercentage > 0 ? "+" : ""}${readinessScore.changePercentage}%`
                    : "Keep going"}
                </span>
                <span>Target 100%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
