"use client";

import Image from "next/image";
import { FluidArrowRight } from "@/utils/fluid_arrow";

interface Props {
  onExplore?: () => void;
}

/**
 * Section - HeroBanner matching Figma Node #338:6608 & Screenshot:
 * 1081px × 319px container with Student Portal tag, 2-line dual-tone headline,
 * subtext, "Explore Courses →" pill button, student studying graphic,
 * and 3 carousel indicator dots below.
 */
export function CoursesHeroBanner({ onExplore }: Props) {
  return (
    <div className="flex w-full flex-col items-center">
      {/* Main Banner Container (#338:6608) */}
      <div className="relative flex min-h-[300px] w-full overflow-hidden rounded-[24px] bg-[#D6E5FF] shadow-[0px_4px_20px_rgba(52,69,201,0.08)] sm:min-h-[320px]">
        {/* Left Content Container (#338:6614) */}
        <div className="relative z-10 flex flex-1 flex-col justify-center p-6 sm:p-10 lg:max-w-[580px]">
          {/* Tag (#338:6615) */}
          <div className="inline-flex w-fit items-center rounded-full border border-emerald-300/80 bg-white/80 px-3 py-1 shadow-2xs backdrop-blur-xs">
            <span className="font-sans text-[10px] font-bold uppercase tracking-wider text-[#3546CA]">
              STUDENT PORTAL
            </span>
          </div>

          {/* Heading 1 - Title (#338:6617 - #338:6618) */}
          <h1 className="mt-3.5 font-sans text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl lg:text-[34px] lg:leading-[40px]">
            Your University <br />
            <span className="text-[#3546CA]">Courses, Your Growth</span>
          </h1>

          {/* Subtext (#338:6619 - #338:6620) */}
          <p className="mt-2.5 max-w-[450px] text-xs font-medium leading-relaxed text-slate-800 sm:text-[13.5px]">
            Explore courses from your university, track your semester progress and build the skills for your future.
          </p>

          {/* Hero CTA Button (#338:6621 - #338:6622) */}
          <div className="mt-5">
            <button
              type="button"
              onClick={onExplore}
              className="inline-flex items-center gap-2 rounded-full bg-[#3546CA] px-6 py-2.5 text-xs font-semibold text-white shadow-[0px_4px_12px_rgba(53,70,202,0.3)] transition-all hover:bg-blue-700 hover:shadow-[0px_6px_16px_rgba(53,70,202,0.4)] active:scale-[0.98] sm:text-sm cursor-pointer"
            >
              <span>Explore Courses</span>
              <FluidArrowRight size={16} strokeWidth={2.5} className="size-4 shrink-0" />
            </button>
          </div>
        </div>

        {/* Right Side Student Graphic (#338:6609 - #338:6613) */}
        <div className="absolute right-0 top-0 bottom-0 hidden w-[52%] md:block lg:w-[50%] overflow-hidden">
          {/* Soft Left Fade Gradient Overlay (#338:6612) */}
          <div className="absolute inset-y-0 left-0 z-10 w-36 bg-gradient-to-r from-[#D6E5FF] via-[#D6E5FF]/80 to-transparent pointer-events-none" />

          {/* Image */}
          <div className="relative size-full">
            <Image
              src="/courses/hero-student-studying.webp"
              alt="Student studying in university library"
              fill
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover object-center"
            />
          </div>
        </div>
      </div>

      {/* Carousel Indicator Dots */}
      <div className="mt-4 flex items-center justify-center gap-1.5" aria-hidden="true">
        <span className="h-1.5 w-7 rounded-full bg-[#1E293B]" />
        <span className="size-1.5 rounded-full bg-[#CBD5E1]" />
        <span className="size-1.5 rounded-full bg-[#CBD5E1]" />
      </div>
    </div>
  );
}
