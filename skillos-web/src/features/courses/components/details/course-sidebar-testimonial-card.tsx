"use client";

import { Star } from "lucide-react";
import type { CourseDetailsDto } from "@/services/courses-api";
import { cn } from "@/lib/utils";

const DEFAULT_TESTIMONIAL = {
  authorName: "Rohan Sharma",
  authorSubtitle: "B.Tech CSE · Semester 3",
  authorAvatarUrl: null as string | null,
  rating: 5,
  comment:
    "Having lectures, coding labs, and assignments organized cleanly inside each unit made revising for exams way faster. The structured roadmap keeps me consistent every week.",
};

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "S";
}

export function CourseSidebarTestimonialCard({
  course,
  className,
}: {
  course: CourseDetailsDto;
  className?: string;
}) {
  const firstReview = course.reviews?.[0];
  const item = firstReview
    ? {
        authorName: firstReview.authorName,
        authorSubtitle: firstReview.authorSubtitle || "Student",
        authorAvatarUrl: firstReview.authorAvatarUrl,
        rating: firstReview.rating > 0 ? Math.min(5, Math.round(firstReview.rating)) : 5,
        comment: firstReview.comment,
      }
    : DEFAULT_TESTIMONIAL;

  return (
    <article
      aria-label="Student testimonial"
      className={cn(
        "flex flex-col gap-4 rounded-xl border border-[#E6EBF0] bg-white p-5 shadow-[0_6px_20px_-14px_rgba(15,23,42,0.12)]",
        className,
      )}
    >
      {/* Header: Quote mark & rating */}
      <div className="flex items-center justify-between gap-2">
        <svg
          width="28"
          height="22"
          viewBox="0 0 36 28"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M8 10.5C8 10.5 7.8 4.2 5.2 2.2C4.6 1.7 3.8 2.1 3.6 2.8C2.4 6.7 1.4 10.8 1.4 15.8C1.4 20.6 4.8 24.4 9.2 24.4C13.5 24.4 16.5 21.1 16.5 16.9C16.5 12.8 13.4 10.1 9.8 10.1C9.1 10.1 8.5 10.2 8 10.5Z"
            fill="#d1fae5"
          />
          <path
            d="M26 10.5C26 10.5 25.8 4.2 23.2 2.2C22.6 1.7 21.8 2.1 21.6 2.8C20.4 6.7 19.4 10.8 19.4 15.8C19.4 20.6 22.8 24.4 27.2 24.4C31.5 24.4 34.5 21.1 34.5 16.9C34.5 12.8 31.4 10.1 27.8 10.1C27.1 10.1 26.5 10.2 26 10.5Z"
            fill="#0F7A5F"
          />
        </svg>

        <div className="flex items-center gap-0.5" aria-label={`${item.rating} out of 5 stars`}>
          {Array.from({ length: item.rating }).map((_, idx) => (
            <Star
              key={idx}
              className="size-3.5 fill-[#f59e0b] text-[#f59e0b]"
              aria-hidden="true"
            />
          ))}
        </div>
      </div>

      {/* Quote */}
      <p className="m-0 border-l-2 border-[#0F7A5F]/25 pl-3 text-[13px] leading-[1.6] text-[#3d4a45]">
        {item.comment}
      </p>

      {/* Author */}
      <div className="flex items-center gap-3 border-t border-[#EDF1F5] pt-3.5">
        {item.authorAvatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.authorAvatarUrl}
            alt={item.authorName}
            className="size-9 shrink-0 rounded-full object-cover ring-2 ring-[#E6F4EF]"
          />
        ) : (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0A4A3A] to-[#0F7A5F] text-[11px] font-bold text-white">
            {initialsOf(item.authorName)}
          </span>
        )}
        <div className="min-w-0">
          <div className="truncate text-[13.5px] font-bold text-[#1C2421]">
            {item.authorName}
          </div>
          <div className="truncate text-[12px] text-[#5A6661]">
            {item.authorSubtitle}
          </div>
        </div>
      </div>
    </article>
  );
}
