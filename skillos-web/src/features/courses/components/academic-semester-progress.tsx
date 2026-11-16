"use client";

import Image from "next/image";
import { Sparkles, ChevronRight, Check, Circle, Code2, Database, MessageSquare } from "lucide-react";
import { FluidArrowRight } from "@/utils/fluid_arrow";

/**
 * AcademicSemesterProgress matching Figma Node #338:6433:
 * Grid with 12 columns:
 * - Left 5 cols: Degree cards (Active Program: B.Tech CSE, Minor Program: Minor in AI)
 * - Right 7 cols: Current Semester Progress (Semester 3 checklist, 66% progress bar, course items)
 */
export function AcademicSemesterProgress() {
  const semesterCourses = [
    {
      id: "c1",
      title: "Programming for Problem Solving",
      status: "Completed",
      icon: Code2,
      iconBg: "bg-blue-50",
      iconColor: "text-course-blue-btn",
      statusColor: "text-emerald-600",
      isCompleted: true,
    },
    {
      id: "c2",
      title: "Data Structures and Algorithms",
      status: "Completed",
      icon: Database,
      iconBg: "bg-purple-50",
      iconColor: "text-purple-600",
      statusColor: "text-emerald-600",
      isCompleted: true,
    },
    {
      id: "c3",
      title: "Database Management Systems",
      status: "In Progress",
      icon: Database,
      iconBg: "bg-teal-50",
      iconColor: "text-teal-600",
      statusColor: "text-course-blue-btn",
      isInProgress: true,
    },
    {
      id: "c4",
      title: "Communication Skills",
      status: "Pending",
      icon: MessageSquare,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
      statusColor: "text-slate-400",
      isPending: true,
    },
  ];

  return (
    <div className="flex w-full flex-col gap-4">
      {/* Header Row (#338:6425) */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col">
          <h2 className="font-sans text-base sm:text-lg font-bold tracking-tight text-slate-900">
            Your Programs &amp; Semesters
          </h2>
          <p className="font-sans text-xs font-medium text-slate-700">
            Quick access to your enrolled programs and semester-wise courses.
          </p>
        </div>

        <button
          type="button"
          className="self-start font-sans text-xs font-bold text-course-green-btn transition-colors hover:underline cursor-pointer sm:self-auto"
        >
          View Full Curriculum &rarr;
        </button>
      </div>

      {/* Grid (#338:6433) */}
      <div className="grid w-full grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column: Degree Cards (5 cols) (#338:6434) */}
        <div className="flex flex-col gap-3 lg:col-span-5">
        {/* Active Program Card (#338:6435) */}
        <div className="group relative flex items-center justify-between overflow-hidden rounded-[16px] border-2 border-emerald-500/30 bg-white p-4 shadow-[0px_2px_8px_rgba(226,232,240,0.5)] transition-all hover:border-emerald-500/50 hover:shadow-md cursor-pointer">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-100/40 to-transparent pointer-events-none" />

          <div className="relative z-10 flex items-center gap-3.5">
            {/* University Crest */}
            <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-black/[0.08] bg-white p-1 shadow-2xs">
              <Image
                src="/courses/university-logo.webp"
                alt="Chandigarh University"
                width={34}
                height={34}
                className="size-full object-contain"
              />
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <h4 className="font-sans text-xs font-bold leading-snug text-slate-900">
                  B.Tech in Computer Science & Engineering
                </h4>
                <span className="rounded-full bg-white px-2 py-0.5 font-sans text-[9px] font-bold text-emerald-600 shadow-2xs border border-emerald-200">
                  Current
                </span>
              </div>
              <span className="font-sans text-[11px] font-semibold text-slate-700">
                Chandigarh University
              </span>
            </div>
          </div>

          <ChevronRight className="relative z-10 size-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
        </div>

        {/* Minor Program Card (#338:6450) */}
        <div className="group relative flex items-center justify-between rounded-[16px] border border-slate-100 bg-white p-4 shadow-[0px_2px_6px_rgba(226,232,240,0.4)] transition-all hover:border-slate-300 hover:shadow-md cursor-pointer">
          <div className="flex items-center gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-blue-50 text-course-blue-btn">
              <Sparkles className="size-5" />
            </div>

            <div className="flex flex-col">
              <h4 className="font-sans text-xs font-bold text-slate-800">
                Minor in Artificial Intelligence
              </h4>
              <span className="font-sans text-[11px] font-normal text-slate-400">
                Chandigarh University
              </span>
            </div>
          </div>

          <ChevronRight className="size-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
        </div>
      </div>

      {/* Right Column: Current Semester Progress (7 cols) (#338:6462) */}
      <div className="flex flex-col justify-between rounded-[16px] border border-slate-100 bg-white p-5 shadow-[0px_2px_8px_rgba(226,232,240,0.5)] lg:col-span-7">
        <div className="flex flex-col gap-2.5">
          {/* Header Info (#338:6465) */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <h4 className="font-sans text-sm font-bold text-slate-800">
                Semester 3
              </h4>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                <span className="font-sans text-[10px] font-semibold text-emerald-700">
                  In Progress
                </span>
              </div>
            </div>
          </div>

          {/* Progress Bar (#338:6472) */}
          <div className="flex flex-col gap-1.5 pt-1">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-[66%] rounded-full bg-emerald-500 transition-all" />
            </div>
            <div className="flex items-center justify-between font-sans text-[11px]">
              <span className="text-slate-500">4 / 6 courses completed</span>
              <span className="font-bold text-slate-700">66%</span>
            </div>
          </div>

          {/* Course Checklist (#338:6480) */}
          <div className="flex flex-col divide-y divide-slate-100 pt-1">
            {semesterCourses.map((c) => {
              const Icon = c.icon;
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between py-2.5 first:pt-1 last:pb-0"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`flex size-6 shrink-0 items-center justify-center rounded-[4px] ${c.iconBg} ${c.iconColor}`}
                    >
                      <Icon className="size-3.5" />
                    </div>
                    <span className="font-sans text-xs font-medium text-slate-700">
                      {c.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className={`font-sans text-[11px] font-semibold ${c.statusColor}`}>
                      {c.status}
                    </span>
                    {c.isCompleted && (
                      <div className="flex size-3.5 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                        <Check className="size-2.5 stroke-[3]" />
                      </div>
                    )}
                    {c.isInProgress && (
                      <span className="size-2 animate-pulse rounded-full bg-blue-500" />
                    )}
                    {c.isPending && (
                      <Circle className="size-3 text-slate-300" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Link (#338:6522) */}
        <div className="mt-4 flex items-center justify-end border-t border-slate-100 pt-3">
          <button
            type="button"
            className="group inline-flex items-center gap-1 font-sans text-xs font-bold text-slate-700 transition-colors hover:text-blue-600 cursor-pointer"
          >
            <span>View All Courses</span>
            <FluidArrowRight size={14} strokeWidth={2.5} className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </div>
    </div>
  );
}
