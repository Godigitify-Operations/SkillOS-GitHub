"use client";

import Image from "next/image";
import Link from "next/link";
import { TechlearnsLogo } from "@/components/brand/techlearns-logo";
import { Search, Bell } from "lucide-react";
import { toast } from "sonner";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { StudentSidebarNav } from "./student-sidebar-nav";
import { StudentProfilePill } from "./student-profile-pill";
import { DASHBOARD_PATH } from "@/lib/routes";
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
function StudentBrandHeader() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;

  return (
    <div
      className={cn(
        "flex h-[72px] shrink-0 items-center border-b border-slate-200/70 lg:h-[84px]",
        collapsed ? "justify-center px-2" : "px-5",
      )}
    >
      <Link
        href={DASHBOARD_PATH}
        onClick={() => setOpenMobile(false)}
        className="flex items-center transition-opacity hover:opacity-90"
        aria-label="techlearns™ — home"
      >
        {collapsed ? (
          <div className="flex size-10 items-center justify-center rounded-xl bg-slate-100 ring-1 ring-slate-200/80 transition-colors hover:bg-slate-200/70">
            <Image
              src="/SkillOS Logo & Fav icon/Favicons.svg"
              alt="SkillOS"
              width={24}
              height={24}
              priority
              className="size-6 object-contain"
            />
          </div>
        ) : (
          <TechlearnsLogo className="h-9" />
        )}
      </Link>
    </div>
  );
}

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
  const handleNotificationsClick = () => {
    toast.info("Notifications (Visual Demo): All caught up! No unread notifications.", {
      description: "This is a prototype action demonstrating the student alert center.",
    });
  };

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon" tone="light">
        <SidebarHeader className="p-0">
          <StudentBrandHeader />
        </SidebarHeader>
        <SidebarContent>
          <StudentSidebarNav />
        </SidebarContent>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="bg-[#F5F8FE] font-sans text-slate-800 antialiased">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 flex h-[64px] shrink-0 items-center justify-between bg-portal-canvas px-3 sm:h-[72px] sm:px-4 md:px-6 lg:h-[84px] lg:pl-14 lg:pr-[30px]">
          <SidebarTrigger className="hidden lg:inline-flex absolute left-3 top-1/2 z-40 -translate-y-1/2 size-9 cursor-pointer rounded-lg border border-slate-200/80 bg-white text-slate-600 shadow-2xs hover:bg-slate-100 hover:text-slate-900" />
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <SidebarTrigger className="size-9 shrink-0 rounded-lg text-slate-600 hover:bg-slate-200/70 lg:hidden cursor-pointer" />

            {/* Custom header left content (e.g. breadcrumbs or title) or Searchbar (#338:5858) */}
            {headerLeft ? (
              <div className="min-w-0 flex-1">{headerLeft}</div>
            ) : (
              <div className="relative hidden w-full max-w-[540px] md:block xl:max-w-[705px]">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-[#9A9A9A]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  type="text"
                  placeholder={searchPlaceholder}
                  value={searchValue}
                  onChange={(e) => onSearchChange?.(e.target.value)}
                  className="h-[50px] w-full rounded-xl border border-[#9A9A9A]/50 bg-portal-search-bg pl-12 pr-4 text-xs text-[#1E1E1E] placeholder:text-[#9A9A9A] transition-all focus:border-portal-theme-blue focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-portal-theme-blue/20"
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
              className="relative flex size-12 items-center justify-center rounded-xl bg-[#F5F7F9] text-slate-700 transition-colors hover:bg-slate-200/70 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="size-5 text-slate-800" strokeWidth={1.75} />
              <span className="absolute right-3 top-3 size-2 rounded-full bg-red-500 ring-2 ring-[#F5F7F9]" />
            </button>

            {/* Student Profile Pill (#338:5873) */}
            <StudentProfilePill />
          </div>
        </header>

        {/* 3. Main Content Container */}
        <main
          className={cn(
            "min-w-0 flex-1",
            noPadding ? "" : "px-4 py-6 sm:px-[30px]",
            className
          )}
        >
          {fullWidth ? (
            children
          ) : (
            <div className="mx-auto w-full max-w-[1720px] space-y-6">{children}</div>
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
