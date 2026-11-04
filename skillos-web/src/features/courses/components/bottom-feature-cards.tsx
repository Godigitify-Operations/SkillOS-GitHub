"use client";

import Image from "next/image";
import { toast } from "sonner";
import { FluidArrowRight } from "@/utils/fluid_arrow";

/**
 * BottomFeatureCards using standalone SVG and image assets from /courses/
 * Matching exact Figma Node #338:6525:
 * 1. Academic Resources: Soft blue card, /courses/icon-academic-resources.svg badge, bullet items, rounded-full CTA
 * 2. Need Help Choosing Courses?: Soft mint card, /courses/icon-ai-sparkles.svg badge, emerald rounded-full CTA
 * 3. Upcoming Deadlines: Soft peach card, /courses/icon-upcoming-deadlines.svg badge, deadline alert/calendar items
 */
export function BottomFeatureCards() {
  const academicResources = [
    "Syllabus & Study Material",
    "Assignments & Notes",
    "Past Year Papers",
    "Important Notices",
  ];

  const handleAction = (title: string) => {
    toast.info(`Opening ${title}`);
  };

  return (
    <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {/* Card 1: Academic Resources (#338:6526) */}
      <div className="relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-[#DCEAFC] bg-[#F0F7FE] p-6 shadow-[0px_4px_20px_rgba(220,234,252,0.45)] min-h-[254px]">
        <div className="flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="font-sans text-base font-bold text-[#0F172A]">
              Academic Resources
            </h3>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-[#D8E8FD]">
              <Image
                src="/courses/icon-academic-resources.svg"
                alt="Academic Resources"
                width={18}
                height={18}
                className="size-[18px]"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2.5">
            {academicResources.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleAction(item)}
                className="group flex items-center gap-2.5 text-left font-sans text-xs text-[#334155] transition-colors hover:text-[#2563EB] cursor-pointer"
              >
                <span className="size-1.5 rounded-full bg-[#2563EB] shrink-0 transition-transform group-hover:scale-125" />
                <span className="line-clamp-1">{item}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 pt-1">
          <button
            type="button"
            onClick={() => handleAction("All Resources")}
            className="group inline-flex items-center gap-2 rounded-full bg-[#2563EB] px-5 py-2.5 font-sans text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 cursor-pointer"
          >
            <span>Explore All Resources</span>
            <FluidArrowRight size={14} strokeWidth={2.5} className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* Card 2: Need Help Choosing Courses? (#338:6554) */}
      <div className="relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-[#CEEED6] bg-[#EAF7EE] p-6 shadow-[0px_4px_20px_rgba(206,238,214,0.45)] min-h-[254px]">
        <div className="flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="font-sans text-base font-bold text-[#0F172A]">
              Need Help Choosing Courses?
            </h3>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-[#D1F2D9]">
              <Image
                src="/courses/icon-ai-sparkles.svg"
                alt="AI Suggestions"
                width={18}
                height={18}
                className="size-[18px]"
              />
            </div>
          </div>

          <p className="mt-3.5 max-w-[260px] font-sans text-xs leading-relaxed text-[#475569]">
            Let AI recommend the best courses based on your program, semester and goals.
          </p>
        </div>

        <div className="mt-5 pt-1">
          <button
            type="button"
            onClick={() => handleAction("AI Suggestions")}
            className="group inline-flex items-center gap-2 rounded-full bg-[#00875A] px-5 py-2.5 font-sans text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#00704A] cursor-pointer"
          >
            <span>Get AI Suggestions</span>
            <FluidArrowRight size={14} strokeWidth={2.5} className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* Card 3: Upcoming Deadlines (#338:6563) */}
      <div className="relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-[#FEE7DC] bg-[#FFF6F0] p-6 shadow-[0px_4px_20px_rgba(254,231,220,0.45)] min-h-[254px]">
        <div className="flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="font-sans text-base font-bold text-[#0F172A]">
              Upcoming Deadlines
            </h3>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-[#FFEBDC]">
              <Image
                src="/courses/icon-upcoming-deadlines.svg"
                alt="Upcoming Deadlines"
                width={18}
                height={18}
                className="size-[18px]"
              />
            </div>
          </div>

          <p className="mt-1 font-sans text-[11px] text-[#64748B]">
            Stay on top of your academic tasks
          </p>

          <div className="mt-4 flex flex-col gap-2.5">
            {/* Deadline 1 */}
            <div className="flex items-center gap-3 rounded-[14px] border border-[#FEE8DC] bg-white p-3 shadow-xs">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#FEF2F2]">
                <Image
                  src="/courses/icon-deadline-alert.svg"
                  alt="Assignment Due"
                  width={18}
                  height={18}
                  className="size-[18px]"
                />
              </div>
              <div className="flex flex-col">
                <span className="font-sans text-xs font-bold text-[#0F172A] line-clamp-1">
                  Data Structures Assignment
                </span>
                <span className="font-sans text-[11px] font-medium text-[#EF4444]">
                  Due in 3 days
                </span>
              </div>
            </div>

            {/* Deadline 2 */}
            <div className="flex items-center gap-3 rounded-[14px] border border-[#FEE8DC] bg-white p-3 shadow-xs">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#FFFBEB]">
                <Image
                  src="/courses/icon-deadline-calendar.svg"
                  alt="Lab Report Due"
                  width={18}
                  height={18}
                  className="size-[18px]"
                />
              </div>
              <div className="flex flex-col">
                <span className="font-sans text-xs font-bold text-[#0F172A] line-clamp-1">
                  Digital Electronics Lab Report
                </span>
                <span className="font-sans text-[11px] font-medium text-[#D97706]">
                  Due in 7 days
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-1 flex justify-start">
          <button
            type="button"
            onClick={() => handleAction("All Deadlines")}
            className="group inline-flex items-center gap-1.5 font-sans text-xs font-bold text-[#EA580C] transition-colors hover:text-[#C2410C] hover:underline cursor-pointer"
          >
            <span>View Deadlines</span>
            <FluidArrowRight size={13} strokeWidth={2.5} className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
