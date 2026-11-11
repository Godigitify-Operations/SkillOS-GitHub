"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, Bell, ChevronLeft, Menu } from "lucide-react";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { StudentProfilePill } from "@/components/layout/student-profile-pill";

/**
 * Unified Student Portal Application Shell matching Figma Node #338:5720 & Frame #452:1252:
 * - Fixed Left Sidebar (280px): techlearns™ brand logo, SidebarNav with active indicator
 * - Fixed Top Navbar (84px): rounded-xl search input (#EEF1F8), notification bell with red badge, and StudentProfilePill
 * - Wide Responsive Main Container: Full-width layout matching Figma (no 1120px restriction)
 * - Mobile Drawer: Slide-over navigation sheet on small screens
 */
export default function StudentPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
            className="flex size-6 items-center justify-center rounded-full border border-slate-300 text-slate-500 transition-colors hover:bg-slate-200 lg:hidden cursor-pointer"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="size-3.5" />
          </button>
        </div>

        {/* Sidebar Nav with active section pills */}
        <SidebarNav onNavigate={() => setMobileMenuOpen(false)} />
      </aside>

      {/* 2. Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navbar (#338:5857) - Fixed / Sticky on Scroll */}
        <header className="sticky top-0 z-30 flex h-[72px] shrink-0 items-center justify-between border-b border-black/[0.04] bg-[#F6F9FE]/95 px-4 backdrop-blur-md sm:px-8 lg:h-[84px]">
          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-200 lg:hidden cursor-pointer"
            aria-label="Open sidebar"
          >
            <Menu className="size-5" />
          </button>

          {/* Top Searchbar (#338:5858) - Matched to 44px (h-11) with #EEF1F8 */}
          <div className="relative hidden w-full max-w-[540px] md:block xl:max-w-[705px]">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search"
              className="h-11 w-full rounded-xl border border-slate-300 bg-[#EEF1F8] pl-11 pr-4 text-xs font-semibold text-slate-900 placeholder:text-slate-500 focus:border-blue-500 focus:bg-white focus:outline-hidden"
            />
          </div>

          {/* Right Action Widgets: Notifications + Student Profile Pill */}
          <div className="flex items-center gap-4 sm:gap-6">
            {/* Notification Bell with Red Alert Dot */}
            <button
              type="button"
              className="relative flex size-11 items-center justify-center rounded-xl bg-white border border-slate-200/80 text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="size-4 text-slate-800" />
              <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-red-500 ring-2 ring-white" />
            </button>

            {/* Student Profile Pill */}
            <StudentProfilePill />
          </div>
        </header>

        {/* 3. Wide Responsive Main Container matching Figma Frame #338:5720 & #452:1252 */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>

      {/* Backdrop for Mobile Sidebar */}
      {mobileMenuOpen && (
        <div
          role="presentation"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-xs lg:hidden"
        />
      )}
    </div>
  );
}

