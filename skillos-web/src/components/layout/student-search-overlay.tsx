"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, CornerDownLeft, Search, TrendingUp, Trophy, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useCourses,
  useUniversityCourses,
} from "@/features/courses/hooks/use-courses";
import { useLearnerContestsQuery } from "@/features/contests/hooks/use-learner-contests";
import {
  COURSES_PATH,
  STUDENT_CONTESTS_PATH,
  courseDetailsPath,
} from "@/lib/routes";

interface StudentSearchOverlayProps {
  open: boolean;
  onClose: () => void;
  initialQuery?: string;
  onQueryChange?: (value: string) => void;
  placeholder?: string;
}

const TRENDING_QUERIES = [
  "System Design",
  "Data Science",
  "Cyber Security",
  "DevOps",
  "TypeScript",
  "Generative AI",
] as const;

type SearchItem = {
  id: string;
  group: "courses" | "contests";
  title: string;
  subtitle?: string;
  meta?: string;
  href: string;
};

export function StudentSearchOverlay(props: StudentSearchOverlayProps) {
  if (!props.open) return null;
  return <StudentSearchOverlayContent {...props} />;
}

function StudentSearchOverlayContent({
  open,
  onClose,
  initialQuery = "",
  onQueryChange,
  placeholder = "Search courses, contests and more",
}: StudentSearchOverlayProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const coursesQuery = useCourses({ page: 1, pageSize: 20 }, open);
  const universityQuery = useUniversityCourses({ page: 1, pageSize: 20 }, open);
  const contestsQuery = useLearnerContestsQuery({ pageSize: 12 });

  const q = query.trim().toLowerCase();

  const matchingCourses = useMemo<SearchItem[]>(() => {
    const combined = [
      ...(universityQuery.data?.items?.items ?? []),
      ...(coursesQuery.data?.items ?? []),
    ];
    const seen = new Set<string>();
    const unique = combined.filter((c) => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });

    const filtered = !q
      ? unique.slice(0, 4)
      : unique
          .filter(
            (c) =>
              c.title.toLowerCase().includes(q) ||
              c.category?.toLowerCase().includes(q) ||
              c.subtitle?.toLowerCase().includes(q),
          )
          .slice(0, 5);

    return filtered.map((c) => ({
      id: `course-${c.id}`,
      group: "courses",
      title: c.title,
      subtitle: [
        c.difficultyLevel,
        c.totalHours > 0 ? `${c.totalHours}h` : null,
      ]
        .filter(Boolean)
        .join(" · ") || undefined,
      meta: c.category || undefined,
      href: courseDetailsPath(c.slug),
    }));
  }, [coursesQuery.data?.items, universityQuery.data?.items?.items, q]);

  const matchingContests = useMemo<SearchItem[]>(() => {
    const items = contestsQuery.data?.items ?? [];
    const filtered = !q
      ? items.slice(0, 3)
      : items
          .filter(
            (c) =>
              c.title.toLowerCase().includes(q) ||
              c.category?.toLowerCase().includes(q) ||
              c.tags?.some((t) => t.toLowerCase().includes(q)),
          )
          .slice(0, 4);

    return filtered.map((c) => ({
      id: `contest-${c.id}`,
      group: "contests",
      title: c.title,
      subtitle: [
        `${c.participantsCount} joined`,
        `${c.problemsCount} ${c.problemsCount === 1 ? "problem" : "problems"}`,
      ].join(" · "),
      meta: c.difficulty || c.category || undefined,
      href: `${STUDENT_CONTESTS_PATH}/${encodeURIComponent(c.slug)}`,
    }));
  }, [contestsQuery.data?.items, q]);

  const allItems = useMemo(
    () => [...matchingCourses, ...matchingContests],
    [matchingCourses, matchingContests],
  );

  const safeActiveIndex =
    allItems.length > 0 ? Math.min(activeIndex, allItems.length - 1) : 0;

  useEffect(() => {
    const id = window.setTimeout(() => inputRef.current?.focus(), 10);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.clearTimeout(id);
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (allItems.length === 0) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % allItems.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + allItems.length) % allItems.length);
      } else if (e.key === "Enter") {
        const target = allItems[safeActiveIndex];
        if (target) {
          e.preventDefault();
          onClose();
          router.push(target.href);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [allItems, safeActiveIndex, onClose, router]);

  const handleInput = (val: string) => {
    setQuery(val);
    setActiveIndex(0);
    onQueryChange?.(val);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search SkillOS"
      className="fixed inset-x-0 top-[56px] bottom-0 z-40 flex flex-col overflow-y-auto bg-[#F5F6F9] animate-in fade-in-0 duration-150"
    >
      <div className="mx-auto flex w-full max-w-[980px] flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
        {/* Full-rounded Hero Search Bar */}
        <div className="flex items-center gap-3.5 rounded-full border border-slate-200/80 bg-white px-6 py-4 shadow-[0_12px_36px_-14px_rgba(15,23,42,0.16)] transition-all focus-within:border-[#364DD2]/40 focus-within:ring-4 focus-within:ring-indigo-100/80">
          <Search
            className="size-5 shrink-0 text-[#364DD2]"
            strokeWidth={2.2}
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => handleInput(e.target.value)}
            placeholder={placeholder}
            aria-label="Search courses, contests and more"
            className="min-w-0 flex-1 bg-transparent text-base text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-[17px]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                handleInput("");
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="shrink-0 cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          >
            esc
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-6 overflow-y-auto pb-4">
          {/* Trending Searches */}
          <div className="flex flex-wrap items-center gap-2.5 px-1">
            <span className="mr-1 text-xs font-semibold text-slate-500">
              Trending:
            </span>
            {TRENDING_QUERIES.map((term) => {
              const isSelected = q === term.toLowerCase();
              return (
                <button
                  key={term}
                  type="button"
                  onClick={() => handleInput(term)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium transition-all",
                    isSelected
                      ? "border-[#364DD2] bg-[#EEF2FF] text-[#364DD2] shadow-xs"
                      : "border-slate-200/80 bg-white text-slate-700 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.12)] hover:border-indigo-200 hover:bg-[#EEF2FF]/70 hover:text-[#364DD2]",
                  )}
                >
                  <TrendingUp
                    className={cn(
                      "size-3",
                      isSelected ? "text-[#364DD2]" : "text-slate-400",
                    )}
                    aria-hidden="true"
                  />
                  <span>{term}</span>
                </button>
              );
            })}
          </div>

          {/* 2-Column Results Grid */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Courses Section */}
            <div className="flex flex-col rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_8px_30px_-14px_rgba(15,23,42,0.1)] sm:p-5">
              <div className="flex items-center justify-between px-2 pb-3">
                <h3 className="m-0 text-[13px] font-bold tracking-tight text-[#0D1538]">
                  Courses
                </h3>
                <Link
                  href={COURSES_PATH}
                  onClick={onClose}
                  className="text-xs font-semibold text-[#364DD2] hover:underline"
                >
                  Go to courses →
                </Link>
              </div>
              {matchingCourses.length > 0 ? (
                <div className="space-y-1">
                  {matchingCourses.map((item, idx) => {
                    const isActive = idx === safeActiveIndex;
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={onClose}
                        className={cn(
                          "group flex items-center justify-between gap-3 rounded-xl px-3 py-3 transition-colors",
                          isActive ? "bg-[#EEF2FF]/80" : "hover:bg-slate-50",
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span
                            className={cn(
                              "flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                              isActive
                                ? "bg-white text-[#364DD2] shadow-xs"
                                : "bg-slate-100/90 text-slate-500",
                            )}
                          >
                            <BookOpen className="size-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <span className="block truncate text-[13.5px] font-semibold text-[#0D1538]">
                              {item.title}
                            </span>
                            {item.subtitle && (
                              <span className="mt-0.5 block truncate text-[11.5px] text-slate-500">
                                {item.subtitle}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {item.meta && (
                            <span className="hidden rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-medium text-slate-600 sm:inline-block">
                              {item.meta}
                            </span>
                          )}
                          {isActive && (
                            <span className="flex size-6 items-center justify-center rounded-md bg-white text-[#364DD2] shadow-xs">
                              <CornerDownLeft className="size-3.5" aria-hidden="true" />
                            </span>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="px-2.5 py-6 text-center text-xs text-slate-500">
                  No matching courses found.
                </div>
              )}
            </div>

            {/* Contests Section */}
            <div className="flex flex-col rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_8px_30px_-14px_rgba(15,23,42,0.1)] sm:p-5">
              <div className="flex items-center justify-between px-2 pb-3">
                <h3 className="m-0 text-[13px] font-bold tracking-tight text-[#0D1538]">
                  Contests &amp; Challenges
                </h3>
                <Link
                  href={STUDENT_CONTESTS_PATH}
                  onClick={onClose}
                  className="text-xs font-semibold text-[#5B21B6] hover:underline"
                >
                  Go to contests →
                </Link>
              </div>
              {matchingContests.length > 0 ? (
                <div className="space-y-1">
                  {matchingContests.map((item, idx) => {
                    const globalIdx = matchingCourses.length + idx;
                    const isActive = globalIdx === safeActiveIndex;
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        onMouseEnter={() => setActiveIndex(globalIdx)}
                        onClick={onClose}
                        className={cn(
                          "group flex items-center justify-between gap-3 rounded-xl px-3 py-3 transition-colors",
                          isActive ? "bg-purple-50/90" : "hover:bg-slate-50",
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span
                            className={cn(
                              "flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                              isActive
                                ? "bg-white text-[#5B21B6] shadow-xs"
                                : "bg-slate-100/90 text-slate-500",
                            )}
                          >
                            <Trophy className="size-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <span className="block truncate text-[13.5px] font-semibold text-[#0D1538]">
                              {item.title}
                            </span>
                            {item.subtitle && (
                              <span className="mt-0.5 block truncate text-[11.5px] text-slate-500">
                                {item.subtitle}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {item.meta && (
                            <span className="hidden rounded-full bg-purple-50 px-2.5 py-0.5 text-[10.5px] font-medium text-[#5B21B6] sm:inline-block">
                              {item.meta}
                            </span>
                          )}
                          {isActive && (
                            <span className="flex size-6 items-center justify-center rounded-md bg-white text-[#5B21B6] shadow-xs">
                              <CornerDownLeft className="size-3.5" aria-hidden="true" />
                            </span>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="px-2.5 py-6 text-center text-xs text-slate-500">
                  No matching contests found.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer keyboard hints */}
        <div className="flex flex-wrap items-center gap-5 border-t border-slate-200/70 px-1 pt-3 pb-1 text-[11.5px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 shadow-2xs">
              ↑↓
            </kbd>
            Navigate
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 shadow-2xs">
              ↵
            </kbd>
            Open
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 shadow-2xs">
              esc
            </kbd>
            Close
          </span>
        </div>
      </div>
    </div>
  );
}
