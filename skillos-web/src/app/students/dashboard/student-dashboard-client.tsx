"use client";

import Image from "next/image";
import Link from "next/link";
import { Search, Bell, ChevronLeft, Menu } from "lucide-react";
import { useState } from "react";
import { StudentProfilePill } from "@/components/layout/student-profile-pill";
import { SidebarNav } from "@/components/layout/sidebar-nav";

/**
 * Dedicated Student Dashboard Shell matching /students/courses shell:
 * - Left Sidebar (280px): techlearns™ brand logo with circular collapse button,
 *   Menu with active "Dashboard" solid blue pill, Lipsum Text sections with blue dot sub-items.
 * - Top Navbar (106px): rounded-xl search input, notification bell with red badge,
 *   and student profile pill with avatar and 3-dots action menu.
 * - Main Area: Displays plain text "No Dashboard!" as requested.
 */
export function StudentDashboardClient() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-[#F6F7F9] font-sans text-slate-800 antialiased">
      {/* 1. Left Sidebar (#338:5721) - Fixed / Sticky on Desktop */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] shrink-0 flex-col border-r border-black/[0.06] bg-[#F9F9F9] transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header (#338:5810) */}
        <div className="flex h-[72px] shrink-0 items-center justify-between px-6 lg:h-[84px]">
          <Link href="/students/dashboard" className="flex items-center">
            <Image
              src="/courses/techlearns-logo.svg"
              alt="techlearns™ Corporate Experience Learning"
              width={180}
              height={36}
              priority
              className="h-9 w-auto"
              style={{ width: "auto" }}
            />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            suppressHydrationWarning
            className="flex size-6 items-center justify-center rounded-full border border-slate-300 text-slate-500 transition-colors hover:bg-slate-200 lg:hidden"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="size-3.5" />
          </button>
        </div>

        {/* Sidebar Nav Sections with reduced border radius */}
        <SidebarNav onNavigate={() => setMobileMenuOpen(false)} />
      </aside>

      {/* 2. Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navbar (#338:5857) - Fixed / Sticky on Scroll */}
        <header className="sticky top-0 z-30 flex h-[72px] shrink-0 items-center justify-between border-b border-black/[0.04] bg-[#F6F9FE]/95 px-4 backdrop-blur-md sm:px-8 lg:h-[84px]">
          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            suppressHydrationWarning
            className="flex size-10 items-center justify-center rounded-xl bg-white border border-slate-200/80 text-slate-700 shadow-2xs hover:bg-slate-100 lg:hidden"
            aria-label="Toggle menu"
          >
            <Menu className="size-5" />
          </button>

          {/* Top Searchbar (#338:5858) - Matched to 44px (h-11) */}
          <div className="relative hidden w-full max-w-[540px] md:block xl:max-w-[705px]">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search"
              suppressHydrationWarning
              className="h-11 w-full rounded-xl border border-slate-300 bg-[#EEF1F8] pl-11 pr-4 text-xs font-semibold text-slate-900 placeholder:text-slate-500 focus:border-blue-500 focus:bg-white focus:outline-hidden"
            />
          </div>

          {/* Right Action Widgets (#338:5865 - #338:5873) */}
          <div className="flex items-center gap-4 sm:gap-6">
            {/* Notification Bell with Red Alert Dot */}
            <button
              type="button"
              suppressHydrationWarning
              className="relative flex size-11 items-center justify-center rounded-xl bg-white border border-slate-200/80 text-slate-700 shadow-2xs transition-colors hover:bg-slate-100"
              aria-label="Notifications"
            >
              <Bell className="size-4 text-slate-800" />
              <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-red-500 ring-2 ring-white" />
            </button>

            {/* Student Profile Pill */}
            <StudentProfilePill />
          </div>
        </header>

        {/* 3. Dashboard Main Container */}
        <main className="flex min-w-0 flex-1 items-center justify-center px-4 py-12 sm:px-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            No Dashboard!
          </h1>
        </main>
      </div>

      {/* Backdrop for Mobile Sidebar */}
      {mobileMenuOpen && (
        <div
          role="presentation"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-2xs lg:hidden"
        />
      )}
    </div>
  );
}
