"use client";

import Image from "next/image";
import Link from "next/link";
import { Search, Bell, ChevronLeft, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useState } from "react";
import { ProblemSolvingScreen } from "./problem-solving-screen";
import { StudentProfilePill } from "@/components/layout/student-profile-pill";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { cn } from "@/lib/utils";

/**
 * Problem Solving Client Shell matching Figma Frame #452:1752:
 * - Collapsed Left Sidebar (72px rail) by default for Code Editor to maximize IDE workspace
 * - Smooth Expand/Collapse toggle support via desktop panel buttons
 * - Sticky Top Navbar with Search & Student Profile
 * - Main IDE Workspace with Two Sum problem, code editor & test cases
 */
export function StudentProblemSolvingClient() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // Default to collapsed when Code Editor opens to maximize IDE real estate
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);

  return (
    <div className="flex h-screen max-h-screen w-full overflow-hidden bg-[#F6F7F9] font-sans text-slate-800 antialiased">
      {/* 1. Left Sidebar - Collapsed (72px) by default for Code Editor */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex shrink-0 flex-col border-r border-black/[0.06] bg-[#F9F9F9] transition-all duration-200 ease-in-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          isSidebarCollapsed ? "lg:w-[72px]" : "lg:w-[260px]",
          mobileMenuOpen ? "translate-x-0 w-[260px]" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Brand Header */}
        <div
          className={cn(
            "flex h-[72px] shrink-0 items-center justify-between border-b border-black/[0.04] bg-[#F9F9F9] lg:h-[80px]",
            isSidebarCollapsed ? "px-3 justify-center" : "px-6"
          )}
        >
          {isSidebarCollapsed ? (
            <Link
              href="/students/code-studio"
              className="flex size-10 items-center justify-center rounded-xl transition-transform hover:scale-105"
              title="Techlearns - Back to Code Studio"
            >
              {/* Techlearns Brand Chevron Mark */}
              <svg width="26" height="26" viewBox="0 0 35 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M17.5122 13.025C18.0202 13.2128 18.2909 13.4185 18.6836 13.7919C18.8189 13.9172 18.9542 14.0446 19.094 14.1765C19.3136 14.3867 19.3136 14.3867 19.5377 14.6014C19.693 14.749 19.8483 14.8965 20.0103 15.0486C21.4501 16.4148 22.8744 17.8034 24.2898 19.1964C25.2416 20.1311 26.1978 21.059 27.1673 21.9713C34.311 28.704 34.311 28.704 34.484 32.0267C34.4219 33.1649 34.271 34.2382 33.9427 35.3293C33.0442 34.8374 32.3875 34.2583 31.6731 33.5249C31.5644 33.4153 31.4579 33.3057 31.347 33.1917C31.0054 32.8429 30.6637 32.4941 30.3243 32.143C29.8783 31.6846 29.4302 31.2285 28.982 30.7701C28.8733 30.6605 28.7646 30.5487 28.6515 30.4347C27.9238 29.6968 27.1695 29.0081 26.3863 28.3328C25.3569 27.416 24.4141 26.4054 23.4512 25.4193C22.535 24.4846 21.6009 23.5924 20.6115 22.736C19.9215 22.1256 19.2803 21.4682 18.6348 20.8108C18.5061 20.6789 18.3774 20.547 18.2421 20.4106C17.9293 20.0931 17.6164 19.7733 17.3036 19.4536C16.272 20.3234 15.2958 21.2267 14.3507 22.1927C14.2243 22.3201 14.0978 22.4498 13.9692 22.5818C13.4345 23.1229 12.902 23.6662 12.3696 24.2096C11.9769 24.6098 11.5842 25.0078 11.1893 25.4059C11.074 25.5266 10.9564 25.6474 10.8366 25.7703C10.2065 26.4076 9.56091 27.0158 8.88426 27.6039C8.01237 28.3664 7.19595 29.1736 6.3884 30.0031C6.09555 30.3005 5.80048 30.6001 5.50763 30.8998C5.05283 31.3626 4.59803 31.8277 4.14323 32.2928C3.69952 32.7467 3.25581 33.1984 2.8121 33.6501C2.67455 33.791 2.53922 33.9296 2.40167 34.0727C2.273 34.2024 2.14654 34.3321 2.01343 34.464C1.9025 34.578 1.79157 34.6921 1.67843 34.8083C1.2924 35.1393 0.904157 35.3428 0.4427 35.5529C-0.225082 30.2826 -0.22508 30.2826 0.828728 28.3708C1.92469 26.98 3.27134 25.9 4.65793 24.82C5.95134 23.7355 7.14048 22.5639 8.31853 21.3542C9.21704 20.4329 10.1111 19.5229 11.0828 18.6821C12.1145 17.7855 13.064 16.8128 14.018 15.8357C16.8444 12.94 16.8444 12.94 17.5122 13.025Z" fill="#3546CA"/>
                <path d="M17.956 0.501551C18.4641 0.689377 18.7347 0.895092 19.1274 1.26851C19.2627 1.39373 19.3981 1.52118 19.5378 1.6531C19.7575 1.86329 19.7575 1.86329 19.9815 2.07795C20.1368 2.22553 20.2921 2.3731 20.4541 2.52515C21.8939 3.89137 23.3182 5.27994 24.7337 6.67298C25.6854 7.60764 26.6416 8.53559 27.6111 9.44789C34.7548 16.1806 34.7548 16.1806 34.9279 19.5033C34.8658 20.6414 34.7149 21.7147 34.3865 22.8059C33.488 22.314 32.8313 21.7348 32.117 21.0014C32.0083 20.8919 31.9018 20.7823 31.7909 20.6683C31.4492 20.3194 31.1075 19.9706 30.7681 19.6196C30.3222 19.1612 29.874 18.705 29.4259 18.2466C29.3172 18.1371 29.2085 18.0253 29.0953 17.9112C28.3676 17.1734 27.6133 16.4847 26.8302 15.8094C25.8008 14.8926 24.8579 13.8819 23.8951 12.8958C22.9788 11.9612 22.0448 11.069 21.0553 10.2126C20.3654 9.60217 19.7242 8.94478 19.0786 8.28739C18.9499 8.15546 18.8213 8.02354 18.6859 7.88714C18.3731 7.56963 18.0603 7.24987 17.7475 6.93012C16.7159 7.79994 15.7397 8.70329 14.7946 9.66925C14.6681 9.79671 14.5417 9.9264 14.413 10.0583C13.8783 10.5994 13.3459 11.1428 12.8134 11.6861C12.4208 12.0864 12.0281 12.4844 11.6332 12.8824C11.5178 13.0032 11.4002 13.1239 11.2804 13.2469C10.6504 13.8842 10.0048 14.4924 9.3281 15.0804C8.45622 15.8429 7.63979 16.6501 6.83224 17.4797C6.5394 17.7771 6.24433 18.0767 5.95148 18.3763C5.49668 18.8392 5.04188 19.3043 4.58708 19.7694C4.14337 20.2233 3.69966 20.675 3.25595 21.1266C3.1184 21.2675 2.98307 21.4061 2.84552 21.5493C2.71685 21.6789 2.59039 21.8086 2.45728 21.9406C2.34635 22.0546 2.23542 22.1686 2.12228 22.2849C1.73625 22.6158 1.348 22.8193 0.886548 23.0295C0.218766 17.7592 0.218767 17.7592 1.27258 15.8474C2.36854 14.4566 3.71519 13.3766 5.10178 12.2966C6.39519 11.2121 7.58433 10.0404 8.76238 8.83074C9.66089 7.9095 10.555 6.99944 11.5267 6.15869C12.5583 5.26205 13.5078 4.28938 14.4618 3.31223C17.2882 0.416582 17.2882 0.416582 17.956 0.501551Z" fill="#3546CA"/>
              </svg>
            </Link>
          ) : (
            <Link href="/students/dashboard" className="flex items-center">
              <Image
                src="/courses/techlearns-logo.svg"
                alt="techlearns™ Corporate Experience Learning"
                width={150}
                height={30}
                priority
                className="h-7 w-auto"
                style={{ width: "auto" }}
              />
            </Link>
          )}

          {/* Close button on Mobile */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="flex size-6 items-center justify-center rounded-full border border-slate-300 text-slate-500 transition-colors hover:bg-slate-200 lg:hidden"
            aria-label="Close sidebar"
          >
            <ChevronLeft className="size-3.5" />
          </button>
        </div>

        {/* Sidebar Nav */}
        <SidebarNav
          onNavigate={() => setMobileMenuOpen(false)}
          collapsed={isSidebarCollapsed}
        />
      </aside>

      {/* Backdrop for mobile drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* 2. Main Layout Area - Strict Viewport Lock */}
      <div className="flex flex-1 flex-col min-w-0 h-screen max-h-screen overflow-hidden">
        {/* Top Navbar - Standard Spacious Bar */}
        <header className="sticky top-0 z-30 flex h-[72px] w-full shrink-0 items-center justify-between border-b border-black/[0.06] bg-[#F6F9FE] px-4 sm:px-6 lg:h-[80px] lg:px-8">
          <div className="flex items-center gap-3">
            {/* Mobile hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-50 lg:hidden"
              aria-label="Open sidebar menu"
            >
              <Menu className="size-5" />
            </button>

            {/* Desktop Quick Sidebar Collapse / Expand Toggle */}
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="hidden lg:flex size-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 shadow-2xs transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
              title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="size-4.5" />
              ) : (
                <PanelLeftClose className="size-4.5" />
              )}
            </button>

            <span className="text-sm font-bold text-slate-900 hidden sm:inline-block">Problem Solving</span>
          </div>

          {/* Search Input */}
          <div className="relative hidden flex-1 max-w-[520px] sm:block mx-4">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search problems, topics, or test cases..."
              className="h-11 w-full rounded-xl border border-slate-300 bg-[#EEF1F8] pr-4 pl-10 text-xs font-semibold text-slate-900 placeholder:text-slate-500 shadow-2xs transition-all focus:border-[#2F49E2] focus:bg-white focus:outline-hidden"
            />
          </div>

          {/* Right Action Icons: Notification Bell + Student Profile Pill */}
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              className="relative flex size-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="size-4.5 text-slate-800" />
              <span className="absolute top-2 right-2 size-2 rounded-full bg-rose-500 ring-2 ring-white" />
            </button>

            <StudentProfilePill />
          </div>
        </header>

        {/* 3. Page Content Area */}
        <main className="flex flex-1 flex-col min-h-0 w-full overflow-hidden px-4 py-3 sm:px-6 sm:py-3.5 lg:px-8">
          <div className="mx-auto flex h-full min-h-0 w-full max-w-[1720px] flex-col">
            <ProblemSolvingScreen />
          </div>
        </main>
      </div>
    </div>
  );
}

