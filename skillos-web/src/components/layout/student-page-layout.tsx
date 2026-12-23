"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  FileCheck2,
  FileText,
  LayoutDashboard,
  Menu,
  Search,
  Terminal,
  Trophy,
} from "lucide-react";
import { SkillOSLogo } from "@/components/brand/skillos-logo";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useSession } from "@/lib/auth/use-session";
import { comingSoon } from "@/lib/coming-soon";
import {
  CODE_STUDIO_PATH,
  COLLABORATE_PATH,
  COMPILER_PATH,
  COURSES_PATH,
  DASHBOARD_PATH,
  NOTIFICATIONS_PATH,
  STUDENT_CONTESTS_PATH,
  STUDENT_LEADERBOARD_PATH,
  STUDENT_SUBMISSIONS_PATH,
} from "@/lib/routes";
import { cn } from "@/lib/utils";
import { MenuType } from "@/services/types/enums";
import { hasPage } from "./implemented-routes";
import { StudentProfilePill } from "./student-profile-pill";
import { CoursesNavDropdown } from "./courses-nav-dropdown";
import { StudentSearchOverlay } from "./student-search-overlay";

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

interface StudentNavItem {
  id: string;
  label: string;
  route: string;
  icon: React.ComponentType<{ className?: string }>;
  menuType?: MenuType;
}

const STUDENT_NAV_ITEMS: StudentNavItem[] = [
  { id: "dashboard", label: "Dashboard", route: DASHBOARD_PATH, icon: LayoutDashboard },
  { id: "courses", label: "Courses", route: COURSES_PATH, icon: FileText },
  { id: "submissions", label: "Submissions", route: STUDENT_SUBMISSIONS_PATH, icon: FileCheck2 },
  {
    id: "contests",
    label: "Contests",
    route: STUDENT_CONTESTS_PATH,
    icon: Trophy,
    menuType: MenuType.StudentContests,
  },
  { id: "compiler", label: "Compiler", route: COMPILER_PATH, icon: Terminal },
];

function isStudentRouteActive(pathname: string, route: string): boolean {
  if (route === COURSES_PATH) {
    return (
      pathname.startsWith(COURSES_PATH) ||
      pathname.startsWith(CODE_STUDIO_PATH) ||
      pathname.startsWith(COLLABORATE_PATH)
    );
  }
  if (route === STUDENT_CONTESTS_PATH) {
    return (
      pathname === STUDENT_CONTESTS_PATH ||
      pathname.startsWith(`${STUDENT_CONTESTS_PATH}/`) ||
      pathname.startsWith(STUDENT_LEADERBOARD_PATH)
    );
  }
  return pathname === route || pathname.startsWith(`${route}/`);
}

/**
 * Standard Student Portal Page Layout:
 * - No left sidebar — clean horizontal top navbar with brand logo, primary nav links
 *   (active link indicated by a bottom underline), notifications, and student profile menu.
 * - Responsive content body with max-w-[1720px] space-y-6.
 */
export function StudentPageLayout({
  children,
  searchPlaceholder = "Search...",
  searchValue,
  onSearchChange,
  headerLeft,
  fullWidth = false,
  noPadding = false,
  className,
}: StudentPageLayoutProps) {
  const pathname = usePathname();
  const { canSeeMenu, isLoading } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const visibleNavItems = isLoading
    ? STUDENT_NAV_ITEMS
    : STUDENT_NAV_ITEMS.filter(
        (item) => item.menuType === undefined || canSeeMenu(item.menuType),
      );

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-white font-sans text-slate-800 antialiased">
      {/* Top Horizontal Navbar */}
      <header className="relative z-50 w-full shrink-0 bg-white py-2.5 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.12)]">
        <div className="mx-auto flex w-full max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: Mobile trigger + Brand Logo + Horizontal Nav Links */}
          <div className="flex min-w-0 items-center gap-3 lg:gap-6">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                aria-label="Open navigation menu"
                className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-700 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="size-5" aria-hidden="true" />
              </SheetTrigger>
              <SheetContent side="left" className="w-72 bg-white p-0">
                <SheetHeader className="border-b border-slate-200/80 px-5 py-4">
                  <SheetTitle className="flex items-center">
                    <SkillOSLogo className="h-8" />
                  </SheetTitle>
                </SheetHeader>
                <nav aria-label="Mobile Navigation" className="flex flex-col gap-1 p-3">
                  {visibleNavItems.map((item) => {
                    const Icon = item.icon;
                    const active = isStudentRouteActive(pathname, item.route);
                    if (!hasPage(item.route)) {
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            comingSoon(item.label);
                            setMobileOpen(false);
                          }}
                          className="flex cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Icon className="size-4 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      );
                    }
                    return (
                      <Link
                        key={item.id}
                        href={item.route}
                        onClick={() => setMobileOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                          active
                            ? "border-l-2 border-[#3546CA] bg-[#EEF2FF]/60 font-semibold text-[#3546CA]"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                        )}
                      >
                        <Icon className="size-4 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </SheetContent>
            </Sheet>

            <Link
              href={DASHBOARD_PATH}
              className="flex shrink-0 items-center transition-opacity hover:opacity-90"
              aria-label="SkillOS — home"
            >
              <SkillOSLogo className="h-8 sm:h-9" />
            </Link>

            {headerLeft ? (
              <div className="min-w-0 flex-1">{headerLeft}</div>
            ) : (
              <nav
                aria-label="Student Navigation"
                className="hidden items-center gap-5 lg:ml-6 lg:flex"
              >
                {visibleNavItems.map((item) => {
                  const active = isStudentRouteActive(pathname, item.route);
                  if (item.id === "courses") {
                    return <CoursesNavDropdown key={item.id} active={active} />;
                  }
                  if (!hasPage(item.route)) {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => comingSoon(item.label)}
                        className="inline-flex cursor-pointer items-center border-b-2 border-transparent px-1 py-1.5 text-[14px] font-medium whitespace-nowrap text-slate-600 transition-colors hover:text-[#3546CA]"
                      >
                        {item.label}
                      </button>
                    );
                  }
                  return (
                    <Link
                      key={item.id}
                      href={item.route}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-flex items-center border-b-2 px-1 py-1.5 text-[14px] whitespace-nowrap transition-colors",
                        active
                          ? "border-[#3546CA] font-semibold text-[#3546CA]"
                          : "border-transparent font-medium text-slate-600 hover:text-[#3546CA]",
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Right: Search Icon + Notifications + Divider + Profile */}
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              aria-label={searchPlaceholder}
              onClick={() => setSearchOpen(true)}
              className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-slate-100/80 text-slate-700 transition-colors hover:bg-slate-200/70"
            >
              <Search className="size-4 text-slate-700" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <Link
              href={NOTIFICATIONS_PATH}
              className="relative flex size-9 items-center justify-center rounded-full bg-slate-100/80 text-slate-700 transition-colors hover:bg-slate-200/70"
              aria-label="Notifications"
            >
              <Bell className="size-4 text-slate-700" strokeWidth={1.75} />
            </Link>

            <span className="hidden h-6 w-px bg-slate-200 sm:block" aria-hidden="true" />

            <StudentProfilePill />
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main
        className={cn(
          "min-w-0 flex-1",
          noPadding ? "" : "px-4 py-6 sm:px-6",
          className,
        )}
      >
        {fullWidth ? (
          children
        ) : (
          <div className="mx-auto w-full max-w-[1160px] space-y-6">{children}</div>
        )}
      </main>

      <StudentSearchOverlay
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        initialQuery={searchValue}
        onQueryChange={onSearchChange}
        placeholder={searchPlaceholder}
      />
    </div>
  );
}
