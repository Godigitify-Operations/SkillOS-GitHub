"use client";

import Image from "next/image";
import Link from "next/link";
import {
  LayoutGrid,
  FileText,
  MessageSquare,
  ClipboardList,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  PieChart,
  Calendar,
  Settings,
  Search,
  Bell,
  User,
  MoreVertical,
  Menu,
} from "lucide-react";
import { useState } from "react";
import { CoursesPage } from "@/features/courses/components/courses-page";

/**
 * Dedicated Student Courses Shell matching Figma Node #338:5720 & User Screenshot exactly:
 * - Left Sidebar (280px): techlearns™ brand logo with circular collapse button,
 *   Menu with active "Courses" solid blue pill, Lipsum Text sections with blue dot sub-items.
 * - Top Navbar (106px): rounded-xl search input, notification bell with red badge,
 *   and student profile pill with avatar and 3-dots action menu.
 * - Main Area: CoursesPage with Hero Banner, Mode Switcher, University Banner,
 *   Semester Pills, and Course Cards.
 */
export function StudentCoursesClient() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(true);

  return (
    <div className="flex min-h-screen w-full bg-[#F6F7F9] font-sans text-slate-800 antialiased">
      {/* 1. Left Sidebar (#338:5721) - 280px Desktop */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-black/[0.06] bg-[#F9F9F9] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header (#338:5810) */}
        <div className="flex h-[90px] items-center justify-between px-6 lg:h-[106px]">
          <Link href="/students/courses" className="flex items-center">
            <Image
              src="/courses/techlearns-logo.svg"
              alt="techlearns™ Corporate Experience Learning"
              width={180}
              height={36}
              priority
              className="h-9 w-auto"
            />
          </Link>
          <button
            type="button"
            className="flex size-6 items-center justify-center rounded-full border border-slate-300 text-slate-500 transition-colors hover:bg-slate-200"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="size-3.5" />
          </button>
        </div>

        {/* Sidebar Nav Sections */}
        <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-2">
          {/* Section 1: MENU (#338:5783) */}
          <div className="flex flex-col gap-1.5">
            <span className="px-3 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              Menu
            </span>
            <Link
              href="/students/dashboard"
              className="flex items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/60"
            >
              <LayoutGrid className="size-4 text-slate-600" />
              <span>Dashboard</span>
            </Link>

            {/* Courses (Active Pill #338:5793: solid blue #2F49E2) */}
            <Link
              href="/students/courses"
              className="flex items-center gap-3.5 rounded-xl bg-[#2F49E2] px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs"
            >
              <FileText className="size-4 text-white" />
              <span>Courses</span>
            </Link>

            <Link
              href="#"
              className="flex items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/60"
            >
              <MessageSquare className="size-4 text-slate-600" />
              <span>Lipsum text</span>
            </Link>
          </div>

          <hr className="border-slate-200/80" />

          {/* Section 2: Lipsum Text (#338:5747) */}
          <div className="flex flex-col gap-1.5">
            <span className="px-3 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              Lipsum Text
            </span>
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => setIsWorkspaceOpen(!isWorkspaceOpen)}
                className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/60"
              >
                <div className="flex items-center gap-3.5">
                  <ChevronDown
                    className={`size-3.5 text-slate-400 transition-transform ${
                      isWorkspaceOpen ? "" : "-rotate-90"
                    }`}
                  />
                  <ClipboardList className="size-4 text-slate-600" />
                  <span>Lipsum text</span>
                </div>
              </button>

              {/* Sub-items with Blue Bullet Dots (#338:5762 - #338:5769) */}
              {isWorkspaceOpen && (
                <div className="ml-10 flex flex-col gap-2 py-1">
                  <div className="flex items-center gap-2.5 text-xs text-slate-600 cursor-pointer hover:text-blue-600">
                    <span className="size-1.5 rounded-full bg-[#2563EB]" />
                    <span>Lipsum text</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-slate-600 cursor-pointer hover:text-blue-600">
                    <span className="size-1.5 rounded-full bg-[#2563EB]" />
                    <span>Lipsum text</span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="flex items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/60"
            >
              <ChevronRight className="size-3.5 text-slate-400" />
              <PieChart className="size-4 text-slate-600" />
              <span>Lipsum text</span>
            </button>
          </div>

          <hr className="border-slate-200/80" />

          {/* Section 3: Lipsum Text (#338:5722) */}
          <div className="flex flex-col gap-1.5">
            <span className="px-3 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              Lipsum Text
            </span>
            <Link
              href="#"
              className="flex items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/60"
            >
              <Calendar className="size-4 text-slate-600" />
              <span>Lipsum text</span>
            </Link>
            <Link
              href="#"
              className="flex items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/60"
            >
              <Settings className="size-4 text-slate-600" />
              <span>Lipsum text</span>
            </Link>
          </div>
        </nav>
      </aside>

      {/* 2. Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navbar (#338:5857) - 106px Height */}
        <header className="flex h-[80px] shrink-0 items-center justify-between border-b border-black/[0.04] bg-[#F6F9FE] px-4 sm:px-8 lg:h-[106px]">
          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-200 lg:hidden"
            aria-label="Open sidebar"
          >
            <Menu className="size-5" />
          </button>

          {/* Top Searchbar (#338:5858) */}
          <div className="relative hidden w-full max-w-[540px] md:block xl:max-w-[705px]">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search"
              className="h-[46px] w-full rounded-xl border border-slate-300/60 bg-[#EEF1F8] pl-11 pr-4 text-xs font-medium text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-hidden"
            />
          </div>

          {/* Right Action Widgets (#338:5865 - #338:5873) */}
          <div className="flex items-center gap-4 sm:gap-6">
            {/* Notification Bell with Red Alert Dot */}
            <button
              type="button"
              className="relative flex size-11 items-center justify-center rounded-xl bg-white border border-slate-200/80 text-slate-600 shadow-2xs transition-colors hover:bg-slate-100"
              aria-label="Notifications"
            >
              <Bell className="size-4 text-slate-700" />
              <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-red-500 ring-2 ring-white" />
            </button>

            {/* Student Profile Pill */}
            <div className="flex items-center gap-3">
              {/* Soft Blue Avatar Circle */}
              <div className="flex size-11 items-center justify-center rounded-full bg-[#D2DAFE] text-[#3546CA]">
                <User className="size-5" />
              </div>
              <div className="hidden flex-col text-left sm:flex">
                <span className="text-xs font-bold text-slate-900">Name</span>
                <span className="text-[11px] text-slate-400">xyz@gmail.com</span>
              </div>
              <button
                type="button"
                className="text-slate-500 hover:text-slate-800"
                aria-label="Profile actions"
              >
                <MoreVertical className="size-4" />
              </button>
            </div>
          </div>
        </header>

        {/* 3. Courses Page Main Container */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <CoursesPage />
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
