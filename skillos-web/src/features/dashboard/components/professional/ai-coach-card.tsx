"use client";

import Link from "next/link";
import Image from "next/image";
import { CODE_STUDIO_PROBLEM_SOLVING_PATH } from "@/lib/routes";
import type { AICoachRecommendation } from "../../types/professional-dashboard";

interface Props {
  recommendation: AICoachRecommendation;
}

/**
 * AI Coach Card
 * Pixel-accurate to Figma #959:240:
 * - 4-circle AI classify icon + "AI Coach" + "Beta" badge
 * - Bold recommendation heading and concise readiness helper
 * - 3D Robot Assistant SVG (#959:250) flush above CTA button
 * - Full-width "Try Now →" action button
 */
export function AICoachCard({ recommendation }: Props) {
  return (
    <div className="relative flex h-full min-h-[295px] flex-col justify-between overflow-hidden rounded-2xl border border-[#DEE3FA] bg-[#EDE9FF] p-5 sm:p-5.5 shadow-xs lg:h-[295px]">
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

        <span className="rounded-full bg-[#AB8BFF] px-2.5 py-0.5 text-[11px] font-semibold text-white">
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

        {/* 3D Robot Assistant SVG (#959:250) positioned slightly above the button */}
        <div className="relative z-10 -mr-1.5 self-end -translate-y-3 sm:-translate-y-3.5 w-[138px] h-[140px] shrink-0 sm:w-[152px] sm:h-[154px]">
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
          className="flex h-[40px] w-full items-center justify-center rounded-md bg-[#3749E8] text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#2e3ec4]"
        >
          {recommendation.ctaLabel ? `${recommendation.ctaLabel} →` : "Try Now →"}
        </Link>
      </div>
    </div>
  );
}

