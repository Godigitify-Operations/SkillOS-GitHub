"use client";

import Link from "next/link";
import Image from "next/image";
import { FluidArrowRight } from "@/components/ui/fluid-arrow";
import { CODE_STUDIO_PROBLEM_SOLVING_PATH } from "@/lib/routes";
import type { AICoachRecommendation } from "../../types/professional-dashboard";

interface Props {
  recommendation: AICoachRecommendation;
}

/**
 * AI Coach Card
 * Unified white + soft blue surface matching the Courses design language.
 */
export function AICoachCard({ recommendation }: Props) {
  return (
    <div className="relative flex h-full min-h-[240px] flex-col justify-between overflow-hidden rounded-2xl border border-[#E1E7FA] bg-gradient-to-br from-white via-[#F7F9FF] to-[#EEF2FF] p-5 sm:p-5.5 shadow-xs transition-shadow hover:shadow-[0_6px_22px_-14px_rgba(15,23,42,0.14)]">
      {/* 1. Header: AI Classify Icon + Title + Beta Badge */}
      <div className="flex items-center gap-2.5">
        <div className="relative size-6 shrink-0">
          <Image
            src="/dashboard/ai-coach-header-icon.svg"
            alt="AI Coach Sparkle Icon"
            width={24}
            height={24}
            priority
            className="object-contain"
          />
        </div>

        <span className="text-base font-bold text-[#0D1538]">
          AI Coach
        </span>

        <span className="rounded-full bg-[#EEF2FF] border border-[#D8E0FB] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#3546CA]">
          Beta
        </span>
      </div>

      {/* 2. Middle Content Area: Recommendation Text + 3D Robot Graphic */}
      <div className="relative flex flex-1 items-center justify-between py-1">
        {/* Left text column */}
        <div className="z-10 max-w-[210px] space-y-2 sm:max-w-[240px]">
          <h3 className="text-base font-bold leading-snug text-[#0D1538] sm:text-[17px]">
            {recommendation.title}
          </h3>
          <p className="text-xs leading-relaxed text-[#5E6789]">
            {recommendation.description}
          </p>
        </div>

        {/* 3D Robot Assistant SVG */}
        <div className="relative z-10 -mr-1.5 self-end -translate-y-2 sm:-translate-y-3 w-[132px] h-[134px] shrink-0 sm:w-[146px] sm:h-[148px]">
          <Image
            src="/dashboard/ai-coach-bot.svg"
            alt="AI Coach 3D Assistant Robot"
            fill
            priority
            className="object-contain object-bottom-right"
          />
        </div>
      </div>

      {/* 3. Bottom CTA Button */}
      <div className="z-10 pt-1">
        <Link
          href={recommendation.ctaHref || CODE_STUDIO_PROBLEM_SOLVING_PATH}
          className="group flex h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-[#3546CA] text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#2a39b0]"
        >
          <span>{recommendation.ctaLabel || "Try Now"}</span>
          <FluidArrowRight
            size={15}
            strokeWidth={2.2}
            className="transition-transform duration-150 group-hover:translate-x-0.5"
          />
        </Link>
      </div>
    </div>
  );
}

