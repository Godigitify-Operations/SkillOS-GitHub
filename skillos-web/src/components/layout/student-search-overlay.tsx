"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, CornerDownLeft, Search, TrendingUp, Trophy } from "lucide-react";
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
    setQuery(initialQuery);
    setActiveIndex(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 10);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.clearTimeout(id);
      document.body.style.overflow = prevOverflow;
    };
  }, [initialQuery]);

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
      <div className="mx-auto flex w-full max-w-[780px] flex-1 flex-col gap-5 px-4 py-6 sm:px-6">
        {/* Top Input Row */}
        <div className="flex items-center gap-3 rounded-xl bg-white px-4 py-3.5 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.12)] sm:px-5">
          <Search
            className="size-4.5 shrink-0 text-[#ea580c]"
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
            className="min-w-0 flex-1 bg-transparent text-[15px] text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="shrink-0 cursor-pointer rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800"
          >
            esc
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto pb-4">
          {/* Trending Searches */}
          <div className="space-y-2.5 px-1">
            <h3 className="m-0 text-xs font-semibold text-slate-600">
              Trending searches
            </h3>
            <div className="flex flex-wrap gap-2">
              {TRENDING_QUERIES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => handleInput(term)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.14)] transition-colors hover:bg-orange-50 hover:text-[#c2410c]"
                >
                  <TrendingUp className="size-3 text-slate-400" aria-hidden="true" />
                  <span>{term}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Courses Section */}
          <div className="rounded-xl bg-white p-3 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.1)] sm:p-4">
            <div className="flex items-center justify-between px-2 pb-2">
              <h3 className="m-0 text-xs font-semibold text-slate-700">Courses</h3>
              <Link
                href={COURSES_PATH}
                onClick={onClose}
                className="text-xs font-semibold text-[#c2410c] hover:underline"
              >
                Go to courses →
              </Link>
            </div>
            {matchingCourses.length > 0 ? (
              <div className="space-y-0.5">
                {matchingCourses.map((item, idx) => {
                  const isActive = idx === safeActiveIndex;
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={onClose}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-lg px-2.5 py-2.5 transition-colors",
                        isActive ? "bg-[#F3F4F8]" : "hover:bg-[#F7F8FB]",
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#F5F6FA] text-slate-500">
                          <BookOpen className="size-4" aria-hidden="true" />
                        </span>
                        <span className="truncate text-[13.5px] font-medium text-slate-800">
                          {item.title}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {item.meta && (
                          <span className="text-xs text-slate-400">{item.meta}</span>
                        )}
                        {isActive && (
                          <span className="flex size-5 items-center justify-center rounded bg-white text-slate-400 shadow-xs">
                            <CornerDownLeft className="size-3" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="px-2.5 py-3 text-xs text-slate-500">
                No matching courses found.
              </div>
            )}
          </div>

          {/* Contests Section */}
          <div className="rounded-xl bg-white p-3 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.1)] sm:p-4">
            <div className="flex items-center justify-between px-2 pb-2">
              <h3 className="m-0 text-xs font-semibold text-slate-700">
                Contests &amp; Challenges
              </h3>
              <Link
                href={STUDENT_CONTESTS_PATH}
                onClick={onClose}
                className="text-xs font-semibold text-[#c2410c] hover:underline"
              >
                Go to contests →
              </Link>
            </div>
            {matchingContests.length > 0 ? (
              <div className="space-y-0.5">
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
                        "flex items-center justify-between gap-3 rounded-lg px-2.5 py-2.5 transition-colors",
                        isActive ? "bg-[#F3F4F8]" : "hover:bg-[#F7F8FB]",
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#F5F6FA] text-slate-500">
                          <Trophy className="size-4" aria-hidden="true" />
                        </span>
                        <span className="truncate text-[13.5px] font-medium text-slate-800">
                          {item.title}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {item.meta && (
                          <span className="text-xs text-slate-400">{item.meta}</span>
                        )}
                        {isActive && (
                          <span className="flex size-5 items-center justify-center rounded bg-white text-slate-400 shadow-xs">
                            <CornerDownLeft className="size-3" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="px-2.5 py-3 text-xs text-slate-500">
                No matching contests found.
              </div>
            )}
          </div>
        </div>

        {/* Footer keyboard hints */}
        <div className="flex flex-wrap items-center gap-4 px-1 pb-2 text-[11px] text-slate-500">
          <span>↑↓ Navigate</span>
          <span>↵ Open</span>
          <span>esc Close</span>
        </div>
      </div>
    </div>
  );
}
