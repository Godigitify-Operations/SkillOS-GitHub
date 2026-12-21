"use client";

import Link from "next/link";
import Image from "next/image";
import { ChevronDown, Info, Sparkles } from "lucide-react";
import { ONBOARDING_PATH } from "@/lib/routes";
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

/**
 * Working Professional Hero Banner
 * Matches Figma Frame #959:149 ("Header Container")
 * Background: #3445CA, borderRadius: 16px, designedHeight: 207px
 * Layout:
 * - Left (x: ~24 to ~400): Greeting, Career Goal, Readiness Score with green bar
 * - Center (x: ~500 to ~660): Single learner with thumbs up (hero-learner-man.webp) flush with bottom
 * - Right (x: ~700 to ~1000): Floating icons constellation (hero-floating-icons.svg)
 */
function getGreeting(): string {
  const hour = new Date().getHours();
  return hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
}

function formatGreetingName(name?: string | null): string {
  if (!name?.trim()) return "Learner";
  const trimmed = name.trim();
  // If an email address was passed, extract and capitalize the clean first name (e.g. saahil.ind.dgp@gmail.com -> Saahil)
  if (trimmed.includes("@")) {
    const localPart = trimmed.split("@")[0];
    const firstWord = localPart.split(/[._-]/)[0];
    if (firstWord) {
      return firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
    }
  }
  // If a full name was passed (e.g. "Saahil Sharma"), extract the first name
  const first = trimmed.split(/\s+/)[0];
  if (first) {
    return first.charAt(0).toUpperCase() + first.slice(1);
  }
  return trimmed;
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

  return (
    <div className="relative w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#3445CA] via-[#3749E8] to-[#2B3AB0] p-6 text-white min-h-[207px] lg:h-[207px] shadow-[0_12px_32px_-16px_rgba(52,69,202,0.55)]">
      {/* 1. Left Section: Greetings & Metrics */}
      <div className="relative z-20 flex h-full flex-col justify-between max-w-2xl">
        {/* Greeting */}
        <div className="space-y-1">
          <h1 suppressHydrationWarning className="text-2xl font-semibold tracking-tight text-white sm:text-3xl lg:text-[32px] lg:leading-[1.25]">
            Good {greeting}, {displayName}!
          </h1>
          <p className="text-sm font-normal text-white/90">
            Keep building, one skill at a time.
          </p>
        </div>

        {/* Career Goal & Readiness Row */}
        <div className="flex flex-wrap items-center gap-5 sm:gap-6 pt-2">
          {/* University Academic Program or Career Goal Dropdown */}
          {isUniversityStudent ? (
            <div className="relative max-w-[280px] sm:max-w-[340px]">
              <span className="block text-[11px] font-semibold text-[#F0F0F0]">
                Academic Program
              </span>
              <p
                className="mt-1 truncate text-sm font-semibold text-white"
                title={programName || undefined}
              >
                {programName?.trim() || "Enrolled Student"}
              </p>
            </div>
          ) : (
            <div className="relative">
              <span className="block text-[11px] font-semibold text-[#F0F0F0]">
                Career Goal
              </span>

              <DropdownMenu modal={false}>
                <DropdownMenuTrigger
                  className="group mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none cursor-pointer max-w-[280px] sm:max-w-[340px]"
                  aria-label="Select career goal"
                >
                  <span className="truncate" title={currentGoal?.label}>
                    {currentGoal?.label || "Select Career Goal"}
                  </span>
                  <ChevronDown className="size-4 shrink-0 opacity-80 transition-transform duration-200 group-data-[popup-open]:rotate-180 group-data-[state=open]:rotate-180" />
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
                    careerGoals.map((goal) => {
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
                    })
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}

          {/* Divider Matching Figma #959:171 */}
          <div className="h-10 w-px bg-white/25 shrink-0" />

          {/* Readiness Score Matching Figma #959:164 */}
          <div className="flex flex-col shrink-0">
            <div className="flex items-center gap-1 text-[11px] font-normal text-white">
              <span>Readiness Score</span>
              <Info className="size-3 text-white/80" />
            </div>

            <div className="mt-1 flex items-center gap-2.5">
              <span className="text-xl font-bold tracking-tight text-white tabular-nums sm:text-2xl">
                {readinessScore.percentage}%
              </span>
              {readinessScore.changePercentage !== 0 && (
                <span className="inline-flex items-center rounded-md bg-[#E4F9EC] px-2 py-0.5 text-[10px] font-bold text-[#12894E] tabular-nums">
                  ↑ +{readinessScore.changePercentage}%
                </span>
              )}
            </div>

            {/* Progress Track */}
            <div className="mt-2 h-[7px] w-36 sm:w-44 overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full bg-[#50CD84] transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, readinessScore.percentage))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Center-Right: Single Learner Character with Thumbs Up (Placed cleanly between score and icons) */}
      <div className="pointer-events-none absolute bottom-0 right-[255px] xl:right-[290px] z-10 hidden lg:block h-[202px] w-[155px]">
        <Image
          src="/dashboard/hero-learner-man.webp"
          alt="Learner Character"
          fill
          priority
          className="object-contain object-bottom"
        />
      </div>

      {/* 3. Right: Floating Icons Constellation (Matching Figma #959:173) */}
      <div className="pointer-events-none absolute -top-1.5 right-0 z-0 hidden lg:block h-[215px] w-[285px] select-none">
        <Image
          src="/dashboard/hero-floating-icons.svg"
          alt="Floating Skill Icons"
          fill
          priority
          className="object-contain object-right"
        />
      </div>
    </div>
  );
}
