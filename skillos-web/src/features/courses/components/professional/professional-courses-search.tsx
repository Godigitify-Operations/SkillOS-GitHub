"use client";

import { Search, X } from "lucide-react";

interface ProfessionalCoursesSearchProps {
  value: string;
  onChange: (value: string) => void;
}

/**
 * Working Professional Courses Search Bar
 * Matches Figma Node #314:5432
 * Dimensions: height 50px, borderRadius 12px, border 0.5px solid #9A9A9A, background rgba(246, 247, 249, 0.48)
 */
export function ProfessionalCoursesSearch({
  value,
  onChange,
}: ProfessionalCoursesSearchProps) {
  return (
    <div className="relative w-full">
      <div className="relative flex h-[50px] w-full items-center gap-3 rounded-xl border border-[#9A9A9A]/60 bg-[#F6F7F9]/80 px-4 transition-all focus-within:border-portal-theme-blue focus-within:bg-white focus-within:shadow-sm">
        <Search className="size-5 shrink-0 text-[#9A9A9A]" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search courses, skills, or career paths to find your next opportunity"
          className="w-full bg-transparent text-sm text-[#0D0F12] placeholder:text-[#9A9A9A] focus:outline-hidden"
        />
        {value.length > 0 && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="rounded-full p-1 text-[#9A9A9A] hover:bg-slate-200 hover:text-slate-700"
            aria-label="Clear search"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}

