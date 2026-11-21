"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

/**
 * Value Proposition Side-by-Side Promo Banners
 * Built with native HTML structure, real typography, interactive buttons,
 * CSS background colors, and isolated SVG/vector illustrations from Figma #314:4845 and #314:4865.
 *
 * Left Banner: Emerald (#149D4B), 5% OFF Student, Green Concentric Circles + Jumping Students + Floating Skill Chips
 * Right Banner: Orange (#F66D18), Working Professional Job Assistance, Office Woman SVG with Peach Panel (#FFEBDE)
 */
export function ProfessionalPromoBanners() {
  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Banner 1: Emerald Student Offer (#314:4845) */}
      <div className="relative flex h-[220px] flex-col justify-between overflow-hidden rounded-[19px] bg-[#149D4B] p-6 text-white shadow-xs sm:p-7 sm:pl-8">
        {/* Right Graphic Cluster: Concentric Circles + Jumping Students + Floating Skill Chips */}
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 h-full w-[270px] select-none sm:w-[320px]">
          {/* Concentric Green Circles (#314:4848) */}
          <div className="absolute -top-7 right-3 size-[230px] sm:-top-8 sm:right-4 sm:size-[243px]">
            <Image
              src="/courses/promo-circles.svg"
              alt="Decorative green circles"
              fill
              className="object-contain"
            />
          </div>

          {/* Jumping Students Celebrating (Exact Vector SVG from Figma) */}
          <div className="absolute right-[44px] top-[26px] z-10 size-[145px] sm:right-[50px] sm:top-[24px] sm:size-[155px]">
            <Image
              src="/courses/jumping-students.svg"
              alt="Students celebrating"
              fill
              priority
              className="object-contain"
            />
          </div>

          {/* Floating HTML Chip (#314:4855) */}
          <div className="absolute left-4 top-5 z-20 flex h-7 items-center justify-center rounded-[6px] bg-gradient-to-br from-[#45B6EE] to-[#10EFBA] px-2.5 shadow-md sm:left-6 sm:top-6 sm:h-8 sm:px-3">
            <span className="font-sans text-[11px] font-bold text-white tracking-wide sm:text-xs">
              HTML
            </span>
          </div>

          {/* Floating CSS Chip (#314:4853) */}
          <div className="absolute bottom-3 left-6 z-20 flex h-8 items-center justify-center rounded-[6px] bg-[#E23744] px-3 shadow-md sm:bottom-4 sm:left-10 sm:h-9 sm:px-4">
            <span className="font-sans text-[11px] font-bold text-white tracking-wide sm:text-xs">
              CSS
            </span>
          </div>

          {/* Floating JS Chip (#314:4851) */}
          <div className="absolute bottom-6 right-3 z-20 flex h-7 items-center justify-center rounded-[6px] bg-[#F66D18] px-3 shadow-md sm:bottom-7 sm:right-6 sm:h-8 sm:px-3.5">
            <span className="font-sans text-[11px] font-bold text-white tracking-wide sm:text-xs">
              JS
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="relative z-10 max-w-[200px] sm:max-w-[240px]">
          <h3 className="text-xl font-bold leading-tight tracking-tight text-white sm:text-2xl lg:text-[25px]">
            Get 5% OFF for
            <br />
            Student
          </h3>
        </div>

        {/* Action Button */}
        <div className="relative z-10">
          <Link
            href="#explore-courses"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF541] px-5 py-2.5 text-xs font-semibold text-[#134795] shadow-xs transition-all hover:bg-yellow-300 hover:shadow-md active:scale-95 cursor-pointer sm:text-sm"
          >
            <span>View Courses</span>
            <ChevronRight className="size-4 shrink-0 text-[#134795]" strokeWidth={2.5} />
          </Link>
        </div>
      </div>

      {/* Banner 2: Orange Working Professional Assistance (#314:4865) */}
      <div className="relative flex h-[220px] flex-col justify-between overflow-hidden rounded-[19px] bg-[#F66D18] p-6 text-white shadow-xs sm:p-7 sm:pl-8">
        {/* Right Office Woman SVG with Peach Panel (#FFEBDE) (#314:4875) */}
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 h-full w-[170px] select-none overflow-hidden rounded-r-[19px] sm:w-[212px]">
          <Image
            src="/courses/promo-working-pro.svg"
            alt="Working professional career assistance"
            fill
            priority
            className="object-cover object-right"
          />
        </div>

        {/* Content */}
        <div className="relative z-10 max-w-[220px] sm:max-w-[260px]">
          <h3 className="text-xl font-bold leading-tight tracking-tight text-white sm:text-2xl lg:text-[25px]">
            Get Job assistance
            <br />
            for Working Professional
          </h3>
        </div>

        {/* Action Button */}
        <div className="relative z-10">
          <Link
            href="#explore-courses"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF541] px-5 py-2.5 text-xs font-semibold text-[#134795] shadow-xs transition-all hover:bg-yellow-300 hover:shadow-md active:scale-95 cursor-pointer sm:text-sm"
          >
            <span>View Courses</span>
            <ChevronRight className="size-4 shrink-0 text-[#134795]" strokeWidth={2.5} />
          </Link>
        </div>
      </div>
    </section>
  );
}
