"use client";

import { Check, Search, SlidersHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Props {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  sortBy: string;
  onSortChange: (sort: string) => void;
}

const SORT_OPTIONS = [
  { id: "recommended", label: "Recommended" },
  { id: "rating", label: "Highest Rated" },
  { id: "hours", label: "Most Comprehensive" },
  { id: "alphabetical", label: "Alphabetical" },
];

/**
 * Compact CourseSearchSortBar matching the All Courses toolbar:
 * Short pill search input on the left + full-rounded Filter/Sort dropdown on the right.
 */
export function CourseSearchSortBar({
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
}: Props) {
  const activeOption = SORT_OPTIONS.find((opt) => opt.id === sortBy) ?? SORT_OPTIONS[0];

  return (
    <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {/* Compact Full-Rounded Search Bar */}
      <div className="relative w-full sm:w-64">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search courses..."
          aria-label="Search courses"
          className="h-9 w-full rounded-full border border-slate-200 bg-slate-50/80 pl-9 pr-3.5 text-xs text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#3546CA] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#3546CA]/15"
        />
      </div>

      {/* Full-Rounded Filter / Sort Dropdown */}
      <div className="flex items-center justify-end">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger
            suppressHydrationWarning
            aria-label="Filter and sort courses"
            className="group inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-[#3546CA] hover:text-[#3546CA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3546CA]/20"
          >
            <SlidersHorizontal
              className="size-3.5 text-slate-500 group-hover:text-[#3546CA]"
              aria-hidden="true"
            />
            <span>{sortBy === "recommended" ? "Filter" : activeOption.label}</span>
            <svg
              viewBox="0 0 10 6"
              className="h-1.5 w-2.5 shrink-0 text-slate-500 transition-transform duration-150 group-hover:text-[#3546CA] group-aria-[expanded=true]:rotate-180"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M0 0.5L5 5.5L10 0.5H0Z" />
            </svg>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            sideOffset={8}
            className="w-52 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-lg"
          >
            {SORT_OPTIONS.map((opt) => {
              const isActive = sortBy === opt.id;
              return (
                <DropdownMenuItem
                  key={opt.id}
                  onClick={() => onSortChange(opt.id)}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium ${
                    isActive
                      ? "bg-[#EEF2FF] font-semibold text-[#3546CA]"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span>{opt.label}</span>
                  {isActive && <Check className="size-3.5 shrink-0 text-[#3546CA]" />}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
