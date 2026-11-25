"use client";

import Image from "next/image";
import Link from "next/link";
import { Search, Bell, ChevronLeft } from "lucide-react";
import { useEffect, Suspense } from "react";
import { ProblemSolvingScreen } from "@/features/code-studio/components/problem-solving/problem-solving-screen";
import { StudentProfilePill } from "@/components/layout/student-profile-pill";
import { STUDENT_DASHBOARD_PATH, STUDENT_CODE_STUDIO_PATH } from "@/lib/routes";

/**
 * Problem Solving Client Shell:
 * - Dedicated full-width IDE view (sidebar removed for maximum screen space)
 * - Prominent "Back" button to return to Code Studio
 * - Techlearns brand logo in navbar
 * - Sticky Top Navbar with Search & Student Profile
 * - Main IDE Workspace with Two Sum problem, code editor & test cases
 */
export function StudentProblemSolvingClient() {
  // Ensure no scrollbar gutter leak on the full-viewport problem solving IDE screen
  useEffect(() => {
    const originalGutter = document.documentElement.style.scrollbarGutter;
    const originalOverflow = document.documentElement.style.overflow;
    document.documentElement.style.scrollbarGutter = "auto";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.documentElement.style.scrollbarGutter = originalGutter;
      document.documentElement.style.overflow = originalOverflow;
    };
  }, []);

  return (
    <div className="flex h-screen max-h-screen w-full flex-col overflow-hidden bg-portal-bg font-sans text-slate-800 antialiased">
      {/* 1. Top Navbar with Back Navigation & Brand Logo */}
      <header className="sticky top-0 z-30 flex h-[68px] sm:h-[72px] lg:h-[80px] w-full shrink-0 items-center justify-between border-b border-black/[0.06] bg-portal-canvas px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          {/* Back button to Code Studio */}
          <Link
            href={STUDENT_CODE_STUDIO_PATH}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-100 transition-colors"
            title="Back to Code Studio"
          >
            <ChevronLeft className="size-4 text-slate-600" />
            <span className="hidden sm:inline">Code Studio</span>
          </Link>

          <div className="hidden h-5 w-px bg-slate-200 sm:block" />

          {/* Techlearns Brand Logo */}
          <Link
            href={STUDENT_DASHBOARD_PATH}
            className="flex items-center transition-opacity hover:opacity-90"
            aria-label="Techlearns™ — home"
          >
            <Image
              src="/courses/techlearns-logo.svg"
              alt="Techlearns™ Corporate Experience Learning"
              width={140}
              height={28}
              priority
              className="h-7 w-auto"
              style={{ width: "auto" }}
            />
          </Link>
        </div>

        {/* Searchbar (#338:5858) - Matched to 44px (h-11) */}
        <div className="relative hidden w-full max-w-[540px] md:block xl:max-w-[705px]">
          <div
            className="pointer-events-none absolute left-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-portal-theme-blue text-white shadow-xs"
            aria-hidden="true"
          >
            <Search className="size-4 text-white" strokeWidth={2.2} />
          </div>
          <input
            type="text"
            placeholder="Search"
            className="h-11 w-full rounded-full border border-slate-300 bg-portal-search-bg pl-12 pr-4 text-xs font-semibold text-slate-900 placeholder:text-slate-500 shadow-2xs transition-all focus:border-portal-theme-blue focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-portal-theme-blue/20"
          />
        </div>

        {/* Right Action Widgets (#338:5865 - #338:5873) */}
        <div className="flex items-center gap-4 sm:gap-6">
          <button
            type="button"
            className="relative flex size-11 items-center justify-center rounded-xl bg-white border border-slate-200/80 text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="size-4 text-slate-800" />
            <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-red-500 ring-2 ring-white" />
          </button>

          <StudentProfilePill />
        </div>
      </header>

      {/* 2. Main Page Content Area - Pinned to Full Viewport */}
      <main className="flex flex-1 flex-col min-h-0 w-full overflow-hidden p-3 sm:p-4">
        <div className="flex h-full min-h-0 w-full flex-col">
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center">
                <div className="size-8 animate-spin rounded-full border-2 border-slate-300 border-t-[#4F46E5]" />
              </div>
            }
          >
            <ProblemSolvingScreen />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
