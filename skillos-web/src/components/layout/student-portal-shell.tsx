"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { SkillOSLogo } from "@/components/brand/skillos-logo";
import { StudentProfilePill } from "@/components/layout/student-profile-pill";
import { cn } from "@/lib/utils";
import { COURSES_PATH } from "@/lib/routes";

interface StudentPortalShellProps {
  children: ReactNode;
  headerClassName?: string;
  brandHref?: string;
}

/**
 * Minimal distraction-free shell for focused/proctored flows (e.g. live contest workspace).
 */
export function StudentPortalShell({
  children,
  headerClassName = "border-b border-border bg-card/95",
  brandHref = COURSES_PATH,
}: StudentPortalShellProps) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-canvas font-sans text-foreground antialiased">
      <header
        className={cn(
          "sticky top-0 z-30 flex h-[64px] shrink-0 items-center backdrop-blur-md",
          headerClassName,
        )}
      >
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link href={brandHref} className="flex shrink-0 items-center">
            <SkillOSLogo className="h-8 sm:h-9" />
          </Link>

          <StudentProfilePill />
        </div>
      </header>

      <main className="flex-1">{children}</main>
    </div>
  );
}
