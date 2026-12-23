"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Briefcase, GraduationCap } from "lucide-react";

/**
 * Refined Side-by-Side Value Proposition Banners
 * Left: Deep Navy-Indigo Student Perk card
 * Right: Clean Slate-White Working Professional Career Assistance card
 */
export function ProfessionalPromoBanners() {
  return (
    <section
      aria-label="Learner benefits"
      className="grid grid-cols-1 gap-5 lg:grid-cols-2"
    >
      {/* Banner 1: Deep Indigo Student Offer */}
      <div
        className="relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-2xl border border-[#2C3EA8]/40 p-6 text-white shadow-[0_10px_30px_-12px_rgba(15,31,75,0.35)] sm:p-7"
        style={{
          background: "linear-gradient(125deg, #0B1739 0%, #16286B 52%, #3144C4 100%)",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full bg-[#6D4AFF]/30 blur-2xl"
        />

        <div className="pointer-events-none absolute right-2 bottom-0 h-[175px] w-[175px] select-none sm:right-4 sm:h-[190px] sm:w-[190px]">
          <Image
            src="/courses/jumping-students.svg"
            alt="Students celebrating"
            fill
            priority
            className="object-contain object-bottom"
          />
        </div>

        <div className="relative z-10 max-w-[270px] space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-100">
            <GraduationCap className="size-3.5" aria-hidden="true" />
            Student Perk
          </span>
          <h3 className="text-xl leading-snug font-bold tracking-tight text-white sm:text-2xl">
            Get 5% off for Students
          </h3>
          <p className="text-xs leading-relaxed text-indigo-100/80">
            Verify your university email to unlock instant student pricing on all roadmaps.
          </p>
        </div>

        <div className="relative z-10 pt-4">
          <Link
            href="#explore-courses"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#0F1F4B] shadow-xs transition-colors hover:bg-indigo-50"
          >
            <span>Explore Courses</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Banner 2: Clean Slate-White Career Assistance */}
      <div className="relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 text-[#0D0F12] shadow-2xs sm:p-7">
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 h-full w-[160px] select-none overflow-hidden sm:w-[190px]">
          <Image
            src="/courses/promo-working-pro.svg"
            alt="Working professional career assistance"
            fill
            priority
            className="object-cover object-right"
          />
        </div>

        <div className="relative z-10 max-w-[280px] space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#3546CA]">
            <Briefcase className="size-3.5" aria-hidden="true" />
            Career Support
          </span>
          <h3 className="text-xl leading-snug font-bold tracking-tight text-[#0D0F12] sm:text-2xl">
            Job Assistance for Professionals
          </h3>
          <p className="text-xs leading-relaxed text-slate-600">
            Portfolio reviews, mock interviews, and verified Skill Passport credentials.
          </p>
        </div>

        <div className="relative z-10 pt-4">
          <Link
            href="#explore-courses"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#3546CA] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#2836a5]"
          >
            <span>Explore Courses</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
