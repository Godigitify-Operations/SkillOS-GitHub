"use client";

import type { ReactNode } from "react";
import { TechlearnsLogo } from "@/components/brand/techlearns-logo";
import Link from "next/link";
import { Bell, Search } from "lucide-react";
import { StudentProfilePill } from "@/components/layout/student-profile-pill";
import { cn } from "@/lib/utils";
import { COURSES_PATH } from "@/lib/routes";

interface StudentPortalShellProps {
  children: ReactNode;
  headerClassName?: string;
  showSidebar?: boolean;
  brandHref?: string;
}

export function StudentPortalShell({
  children,
  headerClassName = "border-b border-border bg-card/95",
  brandHref = COURSES_PATH,
}: StudentPortalShellProps) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-canvas font-sans text-foreground antialiased">
      <header
        className={cn(
          "sticky top-0 z-30 flex h-[72px] shrink-0 items-center backdrop-blur-md lg:h-[84px]",
          headerClassName,
        )}
      >
        <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between gap-6 px-4 sm:px-8 lg:gap-10 lg:px-12">
          <div className="flex min-w-0 flex-1 items-center gap-6 lg:gap-10">
            <Link href={brandHref} className="flex shrink-0 items-center">
              <TechlearnsLogo className="h-9 sm:h-10" />
            </Link>

            <div className="relative hidden w-full max-w-[540px] md:block xl:max-w-[660px]">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-[#9A9A9A]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                type="text"
                placeholder="Search courses..."
                aria-label="Search courses"
                className="h-[50px] w-full rounded-xl border border-[#9A9A9A]/50 bg-portal-search-bg pl-12 pr-4 text-xs text-[#1E1E1E] placeholder:text-[#9A9A9A] transition-all focus:border-portal-theme-blue focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-portal-theme-blue/20"
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <button
              type="button"
              className="relative flex size-12 items-center justify-center rounded-xl bg-[#F5F7F9] text-foreground transition-colors hover:bg-slate-200/70"
              aria-label="Notifications"
            >
              <Bell className="size-4 text-foreground" />
              <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-destructive ring-2 ring-card" />
            </button>

            <StudentProfilePill />
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>
    </div>
  );
}
