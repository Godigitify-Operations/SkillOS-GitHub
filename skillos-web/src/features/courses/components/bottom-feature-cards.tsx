"use client";

import Image from "next/image";
import Link from "next/link";
import { Calendar, Check } from "lucide-react";
import { FluidArrowRight } from "@/utils/fluid_arrow";
import {
  courseDetailsPath,
  COURSES_PATH,
  STUDENT_SUBMISSIONS_PATH,
} from "@/lib/routes";
import { useLearningProgressSummary } from "../hooks/use-courses";

function formatDueIn(isoDate: string): string {
  const diffMs = new Date(isoDate).getTime() - Date.now();
  const days = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due in ${days} days`;
}

/**
 * BottomFeatureCards:
 * 1. Academic Resources — jumps to the student's semester courses & materials
 * 2. Need Help Choosing Courses? — links to the full SkillOS courses catalog
 * 3. Upcoming Deadlines — populated from live assignments via GET /api/learner/learning-progress
 */
export function BottomFeatureCards() {
  const { data: summary } = useLearningProgressSummary();
  const upcomingDeadlines = summary?.upcomingDeadlines ?? [];

  const academicResources = [
    "Syllabus & Study Material",
    "Assignments & Notes",
    "Past Year Papers",
    "Important Notices",
  ];

  const scrollToCourses = () => {
    const target = document.getElementById("course-listings-section");
    target?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {/* Card 1: Academic Resources */}
      <div className="relative flex min-h-[254px] flex-col justify-between overflow-hidden rounded-[24px] border border-course-blue-border bg-gradient-to-br from-course-blue-grad-start to-white p-6 shadow-[0px_2px_6px_-1px_rgba(226,232,240,0.4),0px_4px_20px_-2px_rgba(226,232,240,0.65)] transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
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

        <div className="relative z-10 flex flex-col">
          <h3 className="font-sans text-base font-bold text-slate-900">
            Academic Resources
          </h3>

          <ul className="mt-4 flex flex-col gap-2.5">
            {academicResources.map((item) => (
              <li
                key={item}
                className="flex items-center gap-2 font-sans text-xs text-slate-700"
              >
                <Check className="size-3.5 shrink-0 text-course-blue-btn" strokeWidth={2.5} aria-hidden="true" />
                <span className="line-clamp-1">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 mt-6">
          <button
            type="button"
            onClick={scrollToCourses}
            className="group inline-flex items-center gap-2 rounded-full bg-course-blue-btn px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md active:scale-[0.98] cursor-pointer"
          >
            <span>Explore All Resources</span>
            <FluidArrowRight
              size={14}
              strokeWidth={2.5}
              className="size-3.5 transition-transform group-hover:translate-x-0.5"
            />
          </button>
        </div>
      </div>

      {/* Card 2: Need Help Choosing Courses? */}
      <div className="relative flex min-h-[254px] flex-col justify-between overflow-hidden rounded-[24px] border border-course-green-border bg-gradient-to-br from-course-green-grad-start to-white p-6 shadow-[0px_2px_6px_-1px_rgba(226,232,240,0.4),0px_4px_20px_-2px_rgba(226,232,240,0.65)] transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
        <div className="pointer-events-none absolute bottom-1 right-2 size-[115px] select-none">
          <Image
            src="/courses/ai-courses-3d.svg"
            alt="AI Course Advisor 3D Illustration"
            width={117}
            height={117}
            priority
            className="h-full w-full object-contain drop-shadow-sm"
          />
        </div>

        <div className="relative z-10 flex flex-col">
          <h3 className="font-sans text-base font-bold text-slate-900">
            Need Help Choosing Courses?
          </h3>
          <p className="mt-2 max-w-[240px] font-sans text-xs leading-relaxed text-slate-600">
            Explore curated SkillOS roadmaps and tracks tailored to your semester and career goals.
          </p>
        </div>

        <div className="relative z-10 mt-6">
          <Link
            href={`${COURSES_PATH}?tab=all`}
            className="group inline-flex items-center gap-2 rounded-full bg-course-green-btn px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-emerald-700 hover:shadow-md active:scale-[0.98] cursor-pointer"
          >
            <span>Browse SkillOS Courses</span>
            <FluidArrowRight
              size={14}
              strokeWidth={2.5}
              className="size-3.5 transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </div>

      {/* Card 3: Upcoming Deadlines */}
      <div className="relative flex min-h-[254px] flex-col justify-between overflow-hidden rounded-[24px] border border-course-orange-border bg-gradient-to-br from-course-orange-grad-start to-white p-6 shadow-[0px_2px_6px_-1px_rgba(226,232,240,0.4),0px_4px_20px_-2px_rgba(226,232,240,0.65)] transition-all duration-200 hover:-translate-y-1 hover:shadow-md md:col-span-2 lg:col-span-1">
        <div className="pointer-events-none absolute top-2 right-2 size-[92px] select-none">
          <Image
            src="/courses/upcoming-deadlines-3d.svg"
            alt="Upcoming Deadlines 3D Illustration"
            width={92}
            height={92}
            priority
            className="h-full w-full object-contain drop-shadow-sm"
          />
        </div>

        <div className="relative z-10 flex flex-col">
          <h3 className="font-sans text-base font-bold text-slate-900">
            Upcoming Deadlines
          </h3>
          <p className="mt-0.5 font-sans text-[11px] text-slate-500">
            Stay on top of your academic tasks
          </p>

          <div className="mt-4 flex flex-col gap-2.5">
            {upcomingDeadlines.length === 0 ? (
              <div className="flex items-center gap-3 rounded-[14px] border border-orange-100/70 bg-white/95 p-3 text-xs text-slate-500 shadow-xs">
                <Calendar className="size-4 shrink-0 text-orange-400" />
                <span>No upcoming deadlines right now.</span>
              </div>
            ) : (
              upcomingDeadlines.slice(0, 2).map((deadline) => (
                <Link
                  key={deadline.id}
                  href={courseDetailsPath(deadline.courseSlug)}
                  className="flex items-center gap-3 rounded-[14px] border border-orange-100/70 bg-white/95 p-2.5 shadow-xs transition-all hover:border-orange-200 hover:shadow-sm"
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
                    <Calendar className="size-4" />
                  </div>
                  <div className="flex min-w-0 flex-col">
                    <span className="line-clamp-1 font-sans text-xs font-bold text-slate-800">
                      {deadline.title}
                    </span>
                    <span className="font-sans text-[10px] font-semibold text-rose-600">
                      {formatDueIn(deadline.dueAtUtc)}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="relative z-10 mt-5">
          <Link
            href={STUDENT_SUBMISSIONS_PATH}
            className="group inline-flex items-center gap-1.5 font-sans text-xs font-bold text-course-orange-btn transition-colors hover:text-orange-700 cursor-pointer"
          >
            <span>View All Deadlines</span>
            <FluidArrowRight
              size={14}
              strokeWidth={2.5}
              className="size-3.5 transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </div>
    </div>
  );
}
