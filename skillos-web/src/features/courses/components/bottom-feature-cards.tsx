"use client";

import Image from "next/image";
import { Calendar } from "lucide-react";
import { toast } from "sonner";
import { FluidArrowRight } from "@/utils/fluid_arrow";

/**
 * BottomFeatureCards matching exact Figma Node #338:6525:
 * 1. Academic Resources (#338:6526): Soft blue card with 3D Brain & Graduation cap illustration (#338:6550)
 * 2. Need Help Choosing Courses? (#338:6554): Soft mint card with 3D Chat Bubbles illustration (#338:6562)
 * 3. Upcoming Deadlines (#338:6563): Soft peach card with 3D Task Document & Hourglass illustration (#338:6593)
 */
export function BottomFeatureCards() {
  const academicResources = [
    "Syllabus & Study Material",
    "Assignments & Notes",
    "Past Year Papers",
    "Important Notices",
  ];

  const handleAction = (title: string) => {
    toast.info(`Opening ${title} (Visual Demo)`, {
      description: "This is a prototype preview action.",
    });
  };

  return (
    <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {/* Card 1: Academic Resources (#338:6526) */}
      <div className="relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-course-blue-border bg-gradient-to-br from-course-blue-grad-start to-white p-6 shadow-[0px_2px_6px_-1px_rgba(226,232,240,0.4),0px_4px_20px_-2px_rgba(226,232,240,0.65)] min-h-[254px]">
        {/* 3D Brain with Graduation Cap Illustration (Top Right, #338:6550) */}
        <div className="pointer-events-none absolute top-2.5 right-2 size-[115px] select-none">
          <Image
            src="/courses/academic-resources-3d.svg"
            alt="Academic Resources 3D Illustration"
            width={117}
            height={108}
            priority
            className="h-full w-full object-contain drop-shadow-sm"
          />
        </div>

        <div className="flex flex-col relative z-10">
          <h3 className="font-sans text-base font-bold text-slate-900">
            Academic Resources
          </h3>

          <div className="mt-4 flex flex-col gap-2.5">
            {academicResources.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleAction(item)}
                className="group flex items-center gap-2.5 text-left font-sans text-xs text-slate-700 transition-colors hover:text-course-blue-btn cursor-pointer"
              >
                <span className="size-1.5 rounded-full bg-course-blue-btn shrink-0 transition-transform group-hover:scale-125" />
                <span className="line-clamp-1">{item}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 pt-1 relative z-10">
          <button
            type="button"
            onClick={() => handleAction("All Resources")}
            className="group inline-flex items-center gap-2 rounded-full bg-course-blue-btn px-5 py-2.5 font-sans text-xs font-semibold text-white shadow-xs transition-colors hover:bg-course-blue-btn-hover cursor-pointer"
          >
            <span>Explore All Resources</span>
            <FluidArrowRight size={14} strokeWidth={2.5} className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* Card 2: Need Help Choosing Courses? (#338:6554) */}
      <div className="relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-course-green-border bg-gradient-to-br from-course-green-grad-start to-course-green-grad-end p-6 shadow-[0px_4px_20px_rgba(206,238,214,0.45)] min-h-[254px]">
        {/* 3D Chat Bubbles with Question Marks Illustration (Bottom Right, #338:6562) */}
        <div className="pointer-events-none absolute bottom-3.5 right-2 w-[150px] h-[105px] select-none">
          <Image
            src="/courses/ai-courses-3d.svg"
            alt="AI Course Suggestions 3D Illustration"
            width={158}
            height={107}
            priority
            className="h-full w-full object-contain drop-shadow-sm"
          />
        </div>

        <div className="flex flex-col relative z-10">
          <h3 className="font-sans text-base font-bold text-slate-900">
            Need Help Choosing Courses?
          </h3>

          <p className="mt-3.5 max-w-[210px] font-sans text-xs leading-relaxed text-slate-600">
            Let AI recommend the best courses based on your program, semester and goals.
          </p>
        </div>

        <div className="mt-5 pt-1 relative z-10">
          <button
            type="button"
            onClick={() => handleAction("AI Suggestions")}
            className="group inline-flex items-center gap-2 rounded-full bg-course-green-btn px-5 py-2.5 font-sans text-xs font-semibold text-white shadow-xs transition-colors hover:bg-course-green-btn-hover cursor-pointer"
          >
            <span>Get AI Suggestions</span>
            <FluidArrowRight size={14} strokeWidth={2.5} className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* Card 3: Upcoming Deadlines (#338:6563) */}
      <div className="relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-course-peach-border bg-course-peach-bg p-6 shadow-[0px_4px_20px_rgba(254,231,220,0.45)] min-h-[254px]">
        {/* 3D Task Document & Hourglass Illustration (Top Right, #338:6593) */}
        <div className="pointer-events-none absolute top-6 right-3.5 size-[74px] select-none">
          <Image
            src="/courses/upcoming-deadlines-3d.svg"
            alt="Upcoming Deadlines 3D Illustration"
            width={74}
            height={70}
            priority
            className="h-auto w-full object-contain drop-shadow-sm"
          />
        </div>

        <div className="flex flex-col relative z-10">
          <h3 className="font-sans text-base font-bold text-slate-900">
            Upcoming Deadlines
          </h3>

          <p className="mt-1 font-sans text-[11px] text-slate-500">
            Stay on top of your academic tasks
          </p>

          <div className="mt-4 flex flex-col gap-2.5">
            {/* Deadline 1 */}
            <div className="flex items-center gap-3 rounded-[14px] border border-course-peach-border bg-white p-3 shadow-xs">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-red-50 text-red-500">
                <Calendar className="size-4" />
              </div>
              <div className="flex flex-col">
                <span className="font-sans text-xs font-bold text-slate-900 line-clamp-1">
                  Data Structures Assignment
                </span>
                <span className="font-sans text-[11px] font-medium text-red-500">
                  Due in 3 days
                </span>
              </div>
            </div>

            {/* Deadline 2 */}
            <div className="flex items-center gap-3 rounded-[14px] border border-course-peach-border bg-white p-3 shadow-xs">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-amber-50 text-amber-600">
                <Calendar className="size-4" />
              </div>
              <div className="flex flex-col">
                <span className="font-sans text-xs font-bold text-slate-900 line-clamp-1">
                  Digital Electronics Lab Report
                </span>
                <span className="font-sans text-[11px] font-medium text-amber-600">
                  Due in 7 days
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-1 flex justify-start relative z-10">
          <button
            type="button"
            onClick={() => handleAction("All Deadlines")}
            className="group inline-flex items-center gap-1.5 font-sans text-xs font-bold text-orange-600 transition-colors hover:text-orange-700 hover:underline cursor-pointer"
          >
            <span>View All Deadlines</span>
            <FluidArrowRight size={13} strokeWidth={2.5} className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
}