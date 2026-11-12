"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Bell, ChevronLeft, Menu, Search } from "lucide-react";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { StudentProfilePill } from "@/components/layout/student-profile-pill";
import { cn } from "@/lib/utils";
import { STUDENT_COURSES_PATH } from "@/lib/routes";

interface StudentPortalShellProps {
  children: ReactNode;
  headerClassName?: string;
  showSidebar?: boolean;
  brandHref?: string;
}

export function StudentPortalShell({
  children,
  headerClassName = "border-b border-border bg-card/95",
  showSidebar = true,
  brandHref = STUDENT_COURSES_PATH,
}: StudentPortalShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-canvas font-sans text-foreground antialiased">
      {/* Left Sidebar matching Student Portal Shell */}
      {showSidebar && (
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex w-[264px] shrink-0 flex-col border-r border-border bg-sidebar transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex h-[72px] shrink-0 items-center justify-between px-6 lg:h-[84px]">
            <Link href={brandHref} className="flex items-center">
              <Image
                src="/courses/techlearns-logo.svg"
                alt="techlearns™ Corporate Experience Learning"
                width={170}
                height={34}
                priority
                className="h-8 w-auto"
                style={{ width: "auto" }}
              />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="flex size-6 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted lg:hidden"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="size-3.5" />
            </button>
          </div>

          <SidebarNav onNavigate={() => setMobileMenuOpen(false)} />
        </aside>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            "sticky top-0 z-30 flex h-[72px] shrink-0 items-center backdrop-blur-md lg:h-[84px]",
            headerClassName,
          )}
        >
          <div
            className={cn(
              "flex w-full items-center justify-between gap-4",
              showSidebar
                ? "px-4 sm:px-8"
                : "mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12",
            )}
          >
            {showSidebar ? (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg p-2 text-muted-foreground hover:bg-muted lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu className="size-5" />
              </button>
            ) : (
              <Link href={brandHref} className="flex shrink-0 items-center">
                <Image
                  src="/courses/techlearns-logo.svg"
                  alt="techlearns™ Corporate Experience Learning"
                  width={170}
                  height={34}
                  priority
                  className="h-7 w-auto sm:h-8"
                  style={{ width: "auto" }}
                />
              </Link>
            )}

            <div className="relative hidden w-full max-w-[540px] md:block xl:max-w-[660px]">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search"
                aria-label="Search courses"
                className="h-11 w-full rounded-xl border border-border bg-background pl-11 pr-4 text-xs font-medium text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:outline-hidden"
              />
            </div>

            <div className="flex shrink-0 items-center gap-4 sm:gap-5">
              <button
                type="button"
                className="relative flex size-11 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-2xs transition-colors hover:bg-muted"
                aria-label="Notifications"
              >
                <Bell className="size-4 text-foreground" />
                <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-destructive ring-2 ring-card" />
              </button>

              <StudentProfilePill />
            </div>
          </div>
        </header>

        {children}
      </div>

      {/* Backdrop for Mobile Sidebar */}
      {showSidebar && mobileMenuOpen && (
        <div
          role="presentation"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-xs lg:hidden"
        />
      )}
    </div>
  );
}

