"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, Bell, Menu, ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { StudentSidebarNav } from "./student-sidebar-nav";
import { StudentProfilePill } from "./student-profile-pill";
import { STUDENT_DASHBOARD_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";

interface StudentPageLayoutProps {
  children: React.ReactNode;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  headerLeft?: React.ReactNode;
  fullWidth?: boolean;
  noPadding?: boolean;
  className?: string;
}

/**
 * Standard Student Portal Page Layout:
 * - Shared left sidebar (280px) with Techlearns brand logo and SidebarNav
 * - Responsive mobile drawer with backdrop and smooth translate transition
 * - Unified top navbar (#338:5857) with identical searchbar (#338:5858),
 *   notification bell with red dot badge (#338:5865), and student profile pill (#338:5873)
 * - Responsive content body with max-w-[1720px] space-y-8
 */
export function StudentPageLayout({
  children,
  searchPlaceholder = "Search",
  searchValue,
  onSearchChange,
  headerLeft,
  fullWidth = false,
  noPadding = false,
  className,
}: StudentPageLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNotificationsClick = () => {
    toast.info("Notifications (Visual Demo): All caught up! No unread notifications.", {
      description: "This is a prototype action demonstrating the student alert center.",
    });
  };

  return (
    <div className="flex min-h-screen w-full bg-portal-bg font-sans text-slate-800 antialiased">
      {/* 1. Left Sidebar (#338:5721) - Fixed / Sticky on Desktop */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[280px] shrink-0 flex-col border-r border-black/[0.06] bg-slate-50 transition-transform duration-200 ease-in-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          mobileMenuOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        )}
      >
        {/* Brand Header (#338:5810) */}
        <div className="flex h-[72px] shrink-0 items-center justify-between px-6 lg:h-[84px]">
          <Link
            href={STUDENT_DASHBOARD_PATH}
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center transition-opacity hover:opacity-90"
            aria-label="techlearns™ — home"
          >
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

          {/* Close button on mobile */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="flex size-6 items-center justify-center rounded-full border border-slate-300 text-slate-500 transition-colors hover:bg-slate-200 lg:hidden cursor-pointer"
            aria-label="Close sidebar"
          >
            <ChevronLeft className="size-3.5" />
          </button>
        </div>

        {/* Sidebar Nav */}
        <StudentSidebarNav onNavigate={() => setMobileMenuOpen(false)} />
      </aside>

      {/* Backdrop for mobile drawer */}
      {mobileMenuOpen && (
        <div
          role="button"
          tabIndex={0}
          aria-label="Close sidebar overlay"
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-xs transition-opacity lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          onKeyDown={(e) => {
            if (e.key === "Escape" || e.key === "Enter") setMobileMenuOpen(false);
          }}
        />
      )}

      {/* 2. Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navbar (#338:5857) - Fixed / Sticky on Scroll */}
        <header className="sticky top-0 z-30 flex h-[72px] shrink-0 items-center justify-between border-b border-black/[0.04] bg-portal-canvas/95 px-4 backdrop-blur-md sm:px-8 lg:h-[84px]">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            {/* Hamburger Button for mobile */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-200 lg:hidden cursor-pointer"
              aria-label="Open sidebar"
            >
              <Menu className="size-5" />
            </button>

            {/* Custom header left content (e.g. breadcrumbs or title) or Searchbar (#338:5858) */}
            {headerLeft ? (
              <div className="min-w-0 flex-1">{headerLeft}</div>
            ) : (
              <div className="relative hidden w-full max-w-[540px] md:block xl:max-w-[705px]">
                <div
                  className="pointer-events-none absolute left-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-portal-theme-blue text-white shadow-xs"
                  aria-hidden="true"
                >
                  <Search className="size-4 text-white" strokeWidth={2.2} />
                </div>
                <input
                  type="text"
                  placeholder={searchPlaceholder}
                  value={searchValue}
                  onChange={(e) => onSearchChange?.(e.target.value)}
                  className="h-11 w-full rounded-full border border-slate-300 bg-portal-search-bg pl-12 pr-4 text-xs font-semibold text-slate-900 placeholder:text-slate-500 shadow-2xs transition-all focus:border-portal-theme-blue focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-portal-theme-blue/20"
                />
              </div>
            )}
          </div>

          {/* Right Action Widgets (#338:5865 - #338:5873) */}
          <div className="flex items-center gap-4 sm:gap-6 shrink-0 pl-3">
            {/* Notification Bell with Red Alert Dot (#338:5865) */}
            <button
              type="button"
              onClick={handleNotificationsClick}
              title="Notifications (Visual Demo)"
              className="relative flex size-11 items-center justify-center rounded-xl bg-white border border-slate-200/80 text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="size-4 text-slate-800" />
              <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-red-500 ring-2 ring-white" />
            </button>

            {/* Student Profile Pill (#338:5873) */}
            <StudentProfilePill />
          </div>
        </header>

        {/* 3. Main Content Container */}
        <main
          className={cn(
            "min-w-0 flex-1",
            noPadding ? "" : "px-4 py-8 sm:px-8",
            className
          )}
        >
          {fullWidth ? (
            children
          ) : (
            <div className="mx-auto w-full max-w-[1720px] space-y-8">{children}</div>
          )}
        </main>
      </div>
    </div>
  );
}
