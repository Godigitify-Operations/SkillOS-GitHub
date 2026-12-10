"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { problemSolvingPath } from "@/lib/routes";
import type { DailyChallenge, StreakInfo } from "../../types/professional-dashboard";
import { cn } from "@/lib/utils";

interface Props {
  challenge: DailyChallenge;
  streak: StreakInfo;
}

const TAB_CONTENT = {
  studio: {
    heading: "Continue Practicing",
    subtext: "Build, solve and improve your problem-solving skills.",
    bannerLabel: "Problem of the Day",
    bannerTitle: (challenge: DailyChallenge) => challenge.title,
    badgeText: (challenge: DailyChallenge) => challenge.difficulty,
    badgeBg: "bg-[#FFF4DE] text-[#D47B00]",
    ctaLabel: "Solve Now →",
    ctaHref: (challenge: DailyChallenge) => challenge.solveHref,
  },
  assessments: {
    heading: "Skill Assessments",
    subtext: "Benchmark your proficiency against industry standards.",
    bannerLabel: "Weekly Assessment",
    bannerTitle: () => "Full Stack Readiness Assessment",
    badgeText: () => "45 mins",
    badgeBg: "bg-[#EEF2FF] text-[#3749E8]",
    ctaLabel: "Start Test →",
    ctaHref: () => problemSolvingPath({ topic: "assessment" }),
  },
  prep: {
    heading: "Interview Prep",
    subtext: "Mock technical interviews & system design challenges.",
    bannerLabel: "Mock Interview",
    bannerTitle: () => "System Design & Algorithms Mock",
    badgeText: () => "AI Guided",
    badgeBg: "bg-[#E4F7EE] text-[#10B981]",
    ctaLabel: "Practice →",
    ctaHref: () => problemSolvingPath({ topic: "interview-prep" }),
  },
} as const;

/**
 * Practice & Streak Tracker Card
 * Pixel-accurate to Figma node #959:326:
 * - 3 Practice Tabs: Code Studio (#3749E8 active pill), Assessments, Interview Prep
 * - Heading: "Continue Practicing" (15px semibold #0D1538) & Subtitle (10px #5E6789)
 * - Problem of the Day Banner: exactly 467px wide, 48px height, #F9FAFF, rounded 10px, border #DEE3FA
 * - Separator line: height 138px in #E4E4E4 centered with exact 35px spacing on left and right
 * - Your Streak: Flame gradient vector icon (#959:344), 22px bold title
 * - "14 Days" Badge: 151px × 59px, borderRadius 13px, #FFF0E9 with 24px bold #A93B19 text
 * - 7-day Mon-Sun Grid: 17px rounded-[3px] squares with 11px vertical gap and 16px column gap:
 *   - Mon–Fri: Both top and bottom are green (#50CD84)
 *   - Sat & Sun: Top is green (#50CD84), bottom is empty (#F0F2FF with border)
 */
export function PracticeStreakCard({ challenge, streak }: Props) {
  const [activeTab, setActiveTab] = useState<"studio" | "assessments" | "prep">("studio");
  const currentTab = TAB_CONTENT[activeTab];

  // Exact weekly activity matching Figma node #959:346:
  // Mon–Fri: both top and bottom are green (#50CD84)
  // Sat & Sun: top is green (#50CD84), bottom is empty (#F0F2FF with 1px border)
  const daysActivity = [
    { day: "Mon", top: true, bottom: true },
    { day: "Tue", top: true, bottom: true },
    { day: "Wed", top: true, bottom: true },
    { day: "Thu", top: true, bottom: true },
    { day: "Fri", top: true, bottom: true },
    { day: "Sat", top: true, bottom: false },
    { day: "Sun", top: true, bottom: false },
  ];

  return (
    <div className="rounded-2xl border border-[#DEE3FA] bg-white p-5 sm:p-[21px] shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 lg:gap-0">
        {/* Left Section: Practice Tabs & Problem of the Day */}
        <div className="flex flex-col justify-between w-full min-w-0 lg:max-w-[467px] shrink-0">
          {/* Top: 3 Tabs matching Figma frame #959:369 */}
          <div>
            <div className="flex w-full sm:w-auto sm:inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[rgba(189,189,189,0.31)] bg-[#F8F9FE] p-0.5">
              <button
                type="button"
                onClick={() => setActiveTab("studio")}
                className={cn(
                  "h-[28px] flex-1 sm:flex-initial whitespace-nowrap rounded-full px-2.5 sm:px-4 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer",
                  activeTab === "studio"
                    ? "bg-[#3749E8] text-white shadow-xs"
                    : "text-[#3749E8] hover:bg-slate-200/50"
                )}
              >
                Code Studio
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("assessments")}
                className={cn(
                  "h-[28px] flex-1 sm:flex-initial whitespace-nowrap rounded-full px-2.5 sm:px-4 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer",
                  activeTab === "assessments"
                    ? "bg-[#3749E8] text-white shadow-xs"
                    : "text-[#3749E8] hover:bg-slate-200/50"
                )}
              >
                Assessments
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("prep")}
                className={cn(
                  "h-[28px] flex-1 sm:flex-initial whitespace-nowrap rounded-full px-2.5 sm:px-4 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer",
                  activeTab === "prep"
                    ? "bg-[#3749E8] text-white shadow-xs"
                    : "text-[#3749E8] hover:bg-slate-200/50"
                )}
              >
                Interview Prep
              </button>
            </div>

            <div className="mt-3.5">
              <h3 className="text-[15px] font-semibold text-[#0D1538] leading-tight">
                {currentTab.heading}
              </h3>
              <p className="mt-1 text-[10px] sm:text-xs text-[#5E6789]">
                {currentTab.subtext}
              </p>
            </div>
          </div>

          {/* Dynamic Banner matching activeTab (467px × 48px) */}
          <div className="mt-3.5 flex h-[48px] w-full max-w-[467px] items-center justify-between gap-3 rounded-[10px] border border-[#DEE3FA] bg-[#F9FAFF] px-3.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative size-[30px] shrink-0">
                <Image
                  src="/dashboard/problem-day-icon.svg"
                  alt="Code Icon"
                  width={30}
                  height={30}
                  priority
                  className="object-contain"
                />
              </div>

              <div className="min-w-0">
                <span className="block text-[11px] font-semibold text-[#0D1538] leading-tight">
                  {currentTab.bannerLabel}
                </span>
                <span className="truncate block text-[9px] sm:text-[10px] text-[#5E6789] leading-tight">
                  {currentTab.bannerTitle(challenge)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {currentTab.badgeText(challenge) && (
                <span
                  className={cn(
                    "flex h-[23px] items-center rounded-lg px-2.5 text-[10px] font-semibold",
                    currentTab.badgeBg
                  )}
                >
                  {currentTab.badgeText(challenge)}
                </span>
              )}

              <Link
                href={currentTab.ctaHref(challenge)}
                className="text-[10px] sm:text-xs font-semibold text-[#3749E8] hover:underline whitespace-nowrap"
              >
                {currentTab.ctaLabel}
              </Link>
            </div>
          </div>
        </div>

        {/* Middle Bar: Vertical separator matching Figma #959:380 (height: 138px in #E4E4E4) */}
        <div className="hidden h-[138px] w-px bg-[#E4E4E4] lg:block shrink-0" />

        {/* Right Section: Your Streak (Figma #959:339) */}
        <div className="flex flex-col justify-center space-y-3.5 min-w-0 shrink-0">
          <div className="flex items-center gap-2">
            <div className="relative size-[25px] shrink-0">
              <Image
                src="/dashboard/streak-fire-icon.svg"
                alt="Streak Fire Icon"
                width={25}
                height={25}
                priority
                className="object-contain"
              />
            </div>
            <h2 className="text-[20px] sm:text-[22px] font-bold text-[#0D1538] leading-none">
              Your Streak
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-10 lg:gap-[63px]">
            {/* Streak Count Badge #959:342 (151px × 59px, #FFF0E9) */}
            <div className="flex h-[48px] sm:h-[59px] w-full sm:w-[151px] shrink-0 items-center justify-center rounded-[13px] bg-[#FFF0E9]">
              <span className="text-xl sm:text-2xl font-bold text-[#A93B19]">
                {streak.currentStreakDays} Days
              </span>
            </div>

            {/* 7-day Monday–Sunday visual grid matching Figma #959:346 */}
            <div className="flex w-full sm:w-auto items-center justify-between sm:justify-start gap-2 sm:gap-[16px]">
              {daysActivity.map((d) => (
                <div key={d.day} className="flex flex-col items-center gap-[9px]">
                  <span className="text-[9px] font-medium text-[#5E6789]">
                    {d.day}
                  </span>
                  <div
                    className={cn(
                      "size-[17px] rounded-[3px] transition-colors",
                      d.top
                        ? "bg-[#50CD84]"
                        : "border border-black/28 bg-[#F0F2FF]"
                    )}
                  />
                  <div
                    className={cn(
                      "size-[17px] rounded-[3px] transition-colors",
                      d.bottom
                        ? "bg-[#50CD84]"
                        : "border border-black/28 bg-[#F0F2FF]"
                    )}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
