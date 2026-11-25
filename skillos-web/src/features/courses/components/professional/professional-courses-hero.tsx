"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * Working Professional Courses Hero Banner
 * Matches Figma Frame #314:5679 (width: 1081px, height: 325px, borderRadius: 24px)
 * Background: /courses/courses-hero-banner.webp
 * Primary text & CTA: #1531BA
 */
export function ProfessionalCoursesHero() {
  return (
    <section className="relative w-full overflow-hidden rounded-3xl bg-[#F0F4FF] shadow-xs">
      {/* Background Graphic */}
      <div className="absolute inset-0 pointer-events-none select-none">
        <Image
          src="/courses/courses-hero-banner.webp"
          alt="AI Courses Hero Background"
          fill
          priority
          className="object-cover object-right scale-110"
        />
        {/* Soft gradient overlay on the left to guarantee crisp text contrast */}
        <div className="absolute inset-y-0 left-0 w-3/4 bg-gradient-to-r from-[#F0F4FF] via-[#F0F4FF]/90 to-transparent sm:w-1/2" />
      </div>

      {/* Content Container */}
      <div className="relative z-10 flex min-h-[300px] flex-col justify-center px-8 py-10 sm:min-h-[325px] sm:px-12">
        <h1 className="max-w-xl text-3xl font-bold leading-tight tracking-tight text-[#1531BA] sm:text-4xl lg:text-[46px] lg:leading-[48px]">
          Learn AI from the
          <br />
          companies building it
        </h1>

        <p className="mt-4 max-w-lg text-base font-normal leading-relaxed text-[#1531BA]/90 sm:text-lg">
          Courses and certificates from certified Trainers for Industry level and role.
        </p>

        <div className="mt-6">
          <Link
            href="#explore-courses"
            className="inline-flex items-center gap-2 rounded-lg bg-[#1531BA] px-6 py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-[#102594] hover:shadow-lg active:scale-[0.98]"
          >
            <span>Explore AI courses</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

