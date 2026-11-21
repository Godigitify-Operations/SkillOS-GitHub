"use client";

import Image from "next/image";
import Link from "next/link";
import { Monitor, FileText, Code2 } from "lucide-react";
import type { FocusTask } from "../../types/professional-dashboard";

interface Props {
  tasks: FocusTask[];
}

/**
 * Today's Focus Card
 * Uniform spacing, legible typography (14px titles, 12px subtitles), and flush button alignment
 */
export function TodaysFocusCard({ tasks }: Props) {
  return (
    <div className="flex h-full min-h-[295px] flex-col justify-between rounded-2xl border border-[#DEE3FA] bg-white p-5.5 shadow-xs lg:h-[295px]">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative size-9 shrink-0 overflow-hidden rounded-xl">
              <Image
                src="/dashboard/todays-focus-header-icon.svg"
                alt="Today's Focus Icon"
                fill
                priority
                className="object-contain"
              />
            </div>

            <div>
              <h2 className="text-base font-bold text-[#0D1538]">
                Today&apos;s Focus
              </h2>
              <p className="text-xs text-[#5E6789]">
                Your priority actions to stay on track.
              </p>
            </div>
          </div>

          <Link
            href="/students/code-studio"
            className="text-xs font-semibold text-[#3749E8] transition-colors hover:underline"
          >
            View All →
          </Link>
        </div>

        {/* Divider */}
        <div className="mt-3.5 mb-2 h-px w-full bg-[#DEE3FA]" />
      </div>

      {/* 3 Evenly-Spaced Rows with comfortable top space and balanced gap */}
      <div className="flex flex-1 flex-col justify-between pt-2.5 pb-1 gap-2.5 sm:gap-3">
        {/* Row 1: Graph Algorithms Lesson */}
        <div className="flex items-center justify-between gap-3">
          {/* Left: Icon + Text */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#EFE3FE]">
              <Monitor className="size-4 text-[#8B5CF6]" />
            </div>

            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-[#0D1538]">
                Finish Graph Algorithms Lesson
              </h3>
              <p className="truncate text-xs text-[#5E6789]">
                Learn BFS, DFS and common patterns.
              </p>
            </div>
          </div>

          {/* Center-Right Indicator: Progress Bar */}
          <div className="hidden sm:flex items-center justify-end w-32 shrink-0 gap-2">
            <div className="h-2 w-20 overflow-hidden rounded-full bg-[#F0F2FF]">
              <div
                className="h-full rounded-full bg-[#50CD84]"
                style={{ width: "62%" }}
              />
            </div>
            <span className="text-xs font-semibold text-[#0D1538]">
              62%
            </span>
          </div>

          {/* Right Button */}
          <Link
            href="/students/courses"
            className="flex h-8 w-[105px] sm:w-[115px] shrink-0 items-center justify-center rounded-full bg-[#3749E8] text-xs font-semibold text-white shadow-2xs transition-all hover:bg-[#2e3ec4]"
          >
            Continue
          </Link>
        </div>

        {/* Row 2: Submit API Assignment */}
        <div className="flex items-center justify-between gap-3">
          {/* Left: Icon + Text */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#FFF6E6]">
              <FileText className="size-4 text-[#F59E0B]" />
            </div>

            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-[#0D1538]">
                Submit API Assignment
              </h3>
              <p className="truncate text-xs text-[#5E6789]">
                Build a REST API with auth & testing.
              </p>
            </div>
          </div>

          {/* Center-Right Indicator: Due Tomorrow Badge */}
          <div className="flex items-center justify-end w-32 shrink-0">
            <span className="rounded-full bg-[#FFF0EF] px-3 py-0.5 text-xs font-semibold text-[#FF4545]">
              Due Tomorrow
            </span>
          </div>

          {/* Right Button */}
          <Link
            href="/students/code-studio"
            className="flex h-8 w-[105px] sm:w-[115px] shrink-0 items-center justify-center rounded-full border border-[#DEE3FA] bg-white text-xs font-semibold text-[#3749E8] transition-all hover:bg-slate-50"
          >
            Submit
          </Link>
        </div>

        {/* Row 3: Daily Coding Challenge */}
        <div className="flex items-center justify-between gap-3">
          {/* Left: Icon + Text */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#E4F7EE]">
              <Code2 className="size-4 text-[#10B981]" />
            </div>

            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-[#0D1538]">
                Daily Coding Challenge
              </h3>
              <p className="truncate text-xs text-[#5E6789]">
                Solve today&apos;s problem and keep your streak.
              </p>
            </div>
          </div>

          {/* Center-Right Indicator: Day 14 Badge */}
          <div className="flex items-center justify-end w-32 shrink-0">
            <span className="rounded-full bg-[#FFF5DF] px-3.5 py-0.5 text-xs font-semibold text-[#CB6E00]">
              Day 14
            </span>
          </div>

          {/* Right Button */}
          <Link
            href="/students/code-studio/problem-solving"
            className="flex h-8 w-[105px] sm:w-[115px] shrink-0 items-center justify-center rounded-full border border-[#DEE3FA] bg-white text-xs font-semibold text-[#3749E8] transition-all hover:bg-slate-50"
          >
            Solve Now
          </Link>
        </div>
      </div>
    </div>
  );
}
