"use client";

import Image from "next/image";
import { Star, Clock, BookOpen, Layers, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import type { Course } from "../types/course";

interface Props {
  course: Course;
}

/**
 * Course Card matching Figma Node #403:148 ("card design for courses"):
 * 344px × 464px card with simulated graphical thumbnail, HINGLISH pill badge,
 * metadata pills (ratings, hours, lectures, level), and "View Details" + "Enroll Now" actions.
 */
export function CourseCard({ course }: Props) {
  const handleEnroll = () => {
    toast.success(`Enrolled in ${course.title}!`, {
      description: "Added to your academic workspace.",
    });
  };

  const handleViewDetails = () => {
    toast.info(`Opening details for ${course.title}`);
  };

  return (
    <div className="group flex h-[464px] w-full max-w-[344px] flex-col justify-between overflow-hidden rounded-[16px] border border-[#3445CA]/25 bg-white shadow-[0px_2px_8px_0px_rgba(0,0,0,0.04)] transition-all duration-200 hover:-translate-y-1 hover:border-[#3445CA]/50 hover:shadow-[0px_8px_24px_rgba(52,69,201,0.12)]">
      {/* Top Container */}
      <div className="flex flex-col">
        {/* Course Thumbnail (#403:172) */}
        <div
          className="relative h-[192px] w-full overflow-hidden bg-slate-200"
          style={{ background: course.thumbnailGradient || "linear-gradient(18deg, #7AB2D6, #B8DDF7)" }}
        >
          {course.thumbnailUrl ? (
            <Image
              src={course.thumbnailUrl}
              alt={course.title}
              fill
              sizes="344px"
              className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex size-full items-center justify-center p-6 text-center">
              <span className="font-sans text-lg font-bold text-slate-800/80">{course.title}</span>
            </div>
          )}

          {/* Language Badge (#403:175 - #403:176) */}
          <div className="absolute right-3.5 top-3.5 rounded-[4px] border border-[#D1D5DB] bg-white/95 px-2 py-0.5 shadow-xs backdrop-blur-xs">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700">
              {course.language}
            </span>
          </div>

          {/* Semester Badge */}
          <div className="absolute left-3.5 top-3.5 rounded-[4px] border border-blue-200 bg-blue-50/95 px-2 py-0.5 shadow-xs backdrop-blur-xs">
            <span className="text-[11px] font-bold text-blue-700">
              Sem {course.semester}
            </span>
          </div>
        </div>

        {/* Content Details (#403:150 - #403:171) */}
        <div className="flex flex-col p-4 pb-2">
          {/* Heading 3 (#403:151 - #403:152) */}
          <h3
            className="line-clamp-1 font-sans text-[17px] font-bold leading-[23.4px] text-slate-800 transition-colors group-hover:text-blue-600"
            title={course.title}
          >
            {course.title}
          </h3>

          {/* Tagline (#403:153 - #403:154) */}
          <p className="mt-1 line-clamp-1 text-[13px] font-normal leading-tight text-[#56AD6C]">
            {course.tagline}
          </p>

          {/* University Tag (#403:155 - #403:157) */}
          <div className="mt-2.5 flex items-center gap-2">
            <div className="relative size-[26px] shrink-0 overflow-hidden rounded-md border border-black/10 bg-white p-0.5">
              <Image
                src={course.universityLogo || "/courses/university-logo.png"}
                alt={course.universityName}
                width={24}
                height={24}
                className="size-full object-contain"
              />
            </div>
            <span className="text-[13px] font-medium text-slate-600">
              {course.universityName}
            </span>
          </div>

          {/* Metadata & Rating Badges (#403:158 - #403:171) */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {/* Rating Pill */}
            <div className="flex h-[26px] items-center gap-1 rounded-full border border-[#B8E4DA] bg-white px-2 text-[11px] font-semibold text-slate-800">
              <Star className="size-3 fill-amber-400 text-amber-400" />
              <span>{course.rating.toFixed(1)}</span>
            </div>

            {/* Ratings Count */}
            <div className="flex h-[26px] items-center rounded-full border border-[#B8E4DA] bg-white px-2.5 text-[11px] font-normal text-slate-600">
              <span>{course.ratingsCount}</span>
            </div>

            {/* Total Hours */}
            <div className="flex h-[26px] items-center gap-1 rounded-full border border-[#B8E4DA] bg-white px-2.5 text-[11px] font-normal text-slate-600">
              <Clock className="size-3 text-slate-400" />
              <span>{course.totalHours}</span>
            </div>

            {/* Lectures */}
            <div className="flex h-[26px] items-center gap-1 rounded-full border border-[#B8E4DA] bg-white px-2.5 text-[11px] font-normal text-slate-600">
              <BookOpen className="size-3 text-slate-400" />
              <span>{course.lecturesCount}</span>
            </div>

            {/* Level */}
            <div className="flex h-[26px] items-center gap-1 rounded-full border border-[#B8E4DA] bg-white px-2.5 text-[11px] font-normal text-slate-600">
              <Layers className="size-3 text-slate-400" />
              <span>{course.level}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Price & Action Footer (#403:177 - #403:181) */}
      <div className="flex h-[68px] items-center justify-between border-t border-black/5 px-4">
        {/* View Details Text Link (#403:178 - #403:179) */}
        <button
          type="button"
          onClick={handleViewDetails}
          className="text-sm font-semibold text-[#3445CA] underline underline-offset-2 transition-colors hover:text-blue-800"
        >
          View Details
        </button>

        {/* Enroll Now CTA Button (#403:180 - #403:181) */}
        <button
          type="button"
          onClick={handleEnroll}
          className="flex h-[42px] w-[170px] items-center justify-center gap-1.5 rounded-[8px] bg-[#3445CA] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 active:scale-[0.98]"
        >
          <span>Enroll Now</span>
          <ArrowUpRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
