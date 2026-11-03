"use client";

import { Search, ChevronDown, SlidersHorizontal } from "lucide-react";

interface Props {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  sortBy: string;
  onSortChange: (sort: string) => void;
  totalResults: number;
}

/**
 * CourseSearchSortBar matching Figma Node #338:5939:
 * Search input with rounded-12px container and "Sort by: Recommended" selector.
 */
export function CourseSearchSortBar({
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  totalResults,
}: Props) {
  return (
    <div className="flex w-full max-w-[1082px] flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
      {/* Search Bar (#338:5942) */}
      <div className="relative flex-1 max-w-[776px]">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search courses by title, topic, or keyword..."
          className="h-[38px] w-full rounded-xl border border-[#E2E8F0] bg-white pl-10 pr-4 text-xs font-normal text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-hidden focus:ring-2 focus:ring-blue-100"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
          >
            Clear
          </button>
        )}
      </div>

      {/* Sort By Filter (#338:5948 - #338:5954) */}
      <div className="flex items-center gap-2 self-end sm:self-auto">
        <span className="text-xs font-medium text-slate-500">Sort by</span>
        <div className="relative">
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="h-[38px] cursor-pointer appearance-none rounded-xl border border-[#E2E8F0] bg-white py-1.5 pl-3 pr-8 text-xs font-semibold text-slate-700 shadow-xs focus:border-blue-500 focus:outline-hidden"
          >
            <option value="recommended">Recommended</option>
            <option value="rating">Highest Rated</option>
            <option value="hours">Most Comprehensive</option>
            <option value="alphabetical">Alphabetical</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
        </div>
      </div>
    </div>
  );
}
