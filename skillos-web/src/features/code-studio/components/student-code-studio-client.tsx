"use client";

import Image from "next/image";
import Link from "next/link";
import { Search, Bell, ChevronLeft, Menu } from "lucide-react";
import { useState } from "react";
import { CodeStudioPage } from "./code-studio-page";
import { StudentProfilePill } from "@/components/layout/student-profile-pill";
import { SidebarNav } from "@/components/layout/sidebar-nav";

/**
 * Student Code Studio Shell matching Figma Frame #452:1252:
 * - Fixed Left Sidebar (280px): techlearns™ brand logo, SidebarNav with Code Studio active pill
 * - Fixed Top Navbar (84px): rounded-xl search input, notification bell with red badge, and StudentProfilePill
 * - Main Area: CodeStudioPage with Hero Banner, 2-column assignments & courses layout, and bottom banner
 */
export function StudentCodeStudioClient() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-[#F6F7F9] font-sans text-slate-800 antialiased">
      {/* 1. Left Sidebar (#452:1253) - Fixed / Sticky on Desktop */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] shrink-0 flex-col border-r border-black/[0.06] bg-[#F9F9F9] transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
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
            className="flex size-6 items-center justify-center rounded-full border border-slate-300 text-slate-500 transition-colors hover:bg-slate-200 lg:hidden"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="size-3.5" />
          </button>
        </div>

        {/* Sidebar Nav with Code Studio as active Item */}
        <SidebarNav onNavigate={() => setMobileMenuOpen(false)} />
      </aside>

      {/* Backdrop for mobile drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* 2. Main Layout Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Navbar (#452:1389) */}
        <header className="sticky top-0 z-30 flex h-[72px] w-full items-center justify-between border-b border-black/[0.06] bg-[#F6F9FE] px-4 sm:px-6 lg:h-[84px] lg:px-8">
          {/* Mobile hamburger */}
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-50"
              aria-label="Open sidebar menu"
            >
              <Menu className="size-5" />
            </button>
            <span className="text-sm font-bold text-slate-900">Code Studio</span>
          </div>

          {/* Search Input (#452:1390) */}
          <div className="relative hidden flex-1 max-w-[520px] sm:block">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search assignments, problems, or courses..."
              className="h-11 w-full rounded-xl border border-slate-200/80 bg-white pr-4 pl-10 text-xs text-slate-800 placeholder:text-slate-400 shadow-2xs transition-all focus:border-[#2F49E2] focus:ring-1 focus:ring-[#2F49E2] focus:outline-hidden"
            />
          </div>

          {/* Right Action Icons: Notification Bell + Student Profile Pill */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Notification Bell */}
            <button
              type="button"
              className="relative flex size-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="size-4.5" />
              <span className="absolute top-2 right-2 size-2 rounded-full bg-rose-500 ring-2 ring-white" />
            </button>

            {/* Student Profile Pill */}
            <StudentProfilePill />
          </div>
        </header>

        {/* 3. Page Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1200px]">
            <CodeStudioPage />
          </div>
        </main>
      </div>
    </div>
  );
}

