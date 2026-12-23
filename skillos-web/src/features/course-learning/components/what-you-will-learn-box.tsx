"use client";

import { Check } from "lucide-react";
import type { CourseDetailsDto } from "@/services/courses-api";
import { sortedModules } from "../utils/course-learning";

export function WhatYouWillLearnBox({ course }: { course: CourseDetailsDto }) {
  const outcomes = [...(course.whatYouWillLearn ?? [])].sort(
    (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0),
  );
  const items =
    outcomes.length > 0
      ? outcomes.map((item) => ({
          id: item.id,
          text:
            item.description && item.title && item.description !== item.title
              ? `${item.title}: ${item.description}`
              : item.title || item.description,
        }))
      : sortedModules(course.modules).map((mod) => ({
          id: mod.id,
          text: mod.title,
        }));

  const visibleItems = items.filter((item) => Boolean(item.text?.trim()));
  if (visibleItems.length === 0) return null;

  return (
    <section
      aria-label="What you'll learn"
      className="rounded-lg border border-slate-200 bg-white p-6"
    >
      <h2 className="m-0 text-[22px] leading-tight font-bold tracking-tight text-slate-900">
        What you&apos;ll learn
      </h2>
      <ul className="m-0 mt-4 grid list-none gap-x-8 gap-y-3.5 p-0 sm:grid-cols-2">
        {visibleItems.map((item) => (
          <li
            key={item.id}
            className="flex items-start gap-3 text-[14px] leading-[1.5] text-slate-700"
          >
            <Check
              className="mt-0.5 size-4 shrink-0 text-slate-700"
              strokeWidth={2.2}
              aria-hidden="true"
            />
            <span>{item.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
