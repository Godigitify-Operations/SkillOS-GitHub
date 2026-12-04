"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CODE_STUDIO_PROBLEM_SOLVING_PATH } from "@/lib/routes";

/**
 * Practice & Improve Banner matching Figma Frame #452:1252 / Node #452:1742:
 * - Uses ONLY the clean background image exported from Figma (node #452:1743)
 *   without baked-in text or button
 * - The headline ("Practice & Improve"), description ("Solve curated coding problems..."),
 *   and "Start Practice ->" button are fully coded in React & Tailwind
 * - Clicking "Start Practice" opens the Problem Solving Code screen
 */
export function PracticeImproveBanner() {
  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-[#C4D7FF]/60 bg-[#EEF2FF] shadow-xs lg:rounded-[16px]">
      {/* Background image containing only the gradient & 3D composition (no text or button) */}
      <div className="absolute inset-0 size-full pointer-events-none select-none">
        <Image
          src="/code-studio/practice-banner-clean-bg.webp"
          alt=""
          fill
          priority
          sizes="(max-width: 1200px) 100vw, 1160px"
          className="object-cover object-right"
        />
      </div>

      {/* Coded Content (Text & Interactive Button) */}
      <div className="relative z-10 flex min-h-[148px] flex-col justify-center px-6 py-5 sm:min-h-[152px] sm:px-7 sm:py-6">
        <div className="flex max-w-[340px] sm:max-w-[420px] flex-col">
          <h2 className="text-base font-bold tracking-tight text-[#0F172A] sm:text-lg">
            Practice &amp; Improve
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#475569] sm:text-[13px]">
            Solve curated coding problems and sharpen your skills for upcoming assignments and exams.
          </p>

          <div className="mt-3.5 sm:mt-4">
            <Link
              href={CODE_STUDIO_PROBLEM_SOLVING_PATH}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white shadow-[0px_1px_2px_0px_rgba(99,102,241,0.25)] transition-all hover:bg-indigo-700 hover:shadow-[0px_4px_12px_rgba(79,70,229,0.35)] cursor-pointer"
            >
              <span>Start Practice</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
