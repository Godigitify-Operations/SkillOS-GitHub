"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Bell, Search } from "lucide-react";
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
  brandHref = STUDENT_COURSES_PATH,
}: StudentPortalShellProps) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-canvas font-sans text-foreground antialiased">
      <header
        className={cn(
          "sticky top-0 z-30 flex h-[72px] shrink-0 items-center backdrop-blur-md lg:h-[84px]",
          headerClassName,
        )}
      >
        <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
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

      <main className="flex-1">{children}</main>
    </div>
  );
}
