"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { COMPILER_PATH, COURSES_PATH, DASHBOARD_PATH } from "@/lib/routes";
import { StudentPageLayout } from "./student-page-layout";

/**
 * The learner portal's persistent shell: rendered ONCE by `app/(learner)/layout.tsx`, so the
 * sidebar, topbar and their session queries stay mounted while the learner moves between
 * Dashboard, Courses, Code Studio and Skill Passport. Before this, every page wrapped itself in
 * `<StudentPageLayout>`, which tore the whole shell down and rebuilt it on each navigation.
 *
 * Pages that used to customise the shell through props now do it through this context:
 * - `useLearnerHeader({ headerLeft })` swaps the search box for page-specific header content.
 * - `useLearnerSearch(placeholder)` claims the search box and reads what the learner types.
 *
 * Both are released when the page unmounts, and the search text is cleared on every route change,
 * so one page's header or query never leaks into the next.
 */

interface LearnerHeaderConfig {
  headerLeft?: React.ReactNode;
}

interface LearnerShellContextValue {
  setHeader: (config: LearnerHeaderConfig | null) => void;
  setSearchPlaceholder: (placeholder: string | null) => void;
  search: string;
  setSearch: (value: string) => void;
}

const LearnerShellContext = createContext<LearnerShellContextValue | null>(null);

function useLearnerShellContext(): LearnerShellContextValue {
  const context = useContext(LearnerShellContext);
  if (!context) {
    throw new Error("Learner shell hooks must be used inside app/(learner)/layout.tsx.");
  }
  return context;
}

export function LearnerShell({
  children,
  fullWidth,
  noPadding,
}: {
  children: React.ReactNode;
  fullWidth?: boolean;
  noPadding?: boolean;
}) {
  const pathname = usePathname();
  const [header, setHeader] = useState<LearnerHeaderConfig | null>(null);
  const [searchPlaceholder, setSearchPlaceholder] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [searchPath, setSearchPath] = useState(pathname);

  // A query typed on one page means nothing on the next: reset it during render on route change
  // (React's documented pattern for state derived from a changing value) rather than in an effect.
  if (searchPath !== pathname) {
    setSearchPath(pathname);
    setSearch("");
  }

  const value = useMemo<LearnerShellContextValue>(
    () => ({ setHeader, setSearchPlaceholder, search, setSearch }),
    [search],
  );

  const isCompilerRoute =
    pathname === COMPILER_PATH || pathname.startsWith(`${COMPILER_PATH}/`);
  const isDashboardRoute =
    pathname === DASHBOARD_PATH || pathname.startsWith(`${DASHBOARD_PATH}/`);
  const isCoursesRoute =
    pathname === COURSES_PATH || pathname.startsWith(`${COURSES_PATH}/`);

  return (
    <LearnerShellContext.Provider value={value}>
      <StudentPageLayout
        headerLeft={header?.headerLeft}
        searchPlaceholder={searchPlaceholder ?? undefined}
        searchValue={search}
        onSearchChange={setSearch}
        fullWidth={fullWidth || isCompilerRoute || isDashboardRoute || isCoursesRoute}
        noPadding={noPadding || isCompilerRoute || isDashboardRoute || isCoursesRoute}
        lockViewport={isCompilerRoute}
        className={isCompilerRoute ? "flex min-h-0 flex-col" : undefined}
      >
        {children}
      </StudentPageLayout>
    </LearnerShellContext.Provider>
  );
}

/**
 * Replaces the topbar's search box with page-specific content while the calling page is mounted.
 * Pass a STABLE node (module-level JSX or memoised) — a new element on every render would re-set
 * the header on every render.
 */
export function useLearnerHeader(config: LearnerHeaderConfig): void {
  const { setHeader } = useLearnerShellContext();
  const { headerLeft } = config;

  useEffect(() => {
    setHeader({ headerLeft });
    return () => setHeader(null);
  }, [setHeader, headerLeft]);
}

/** Claims the topbar search box for the calling page and returns what the learner has typed. */
export function useLearnerSearch(placeholder: string): string {
  const { setSearchPlaceholder, search } = useLearnerShellContext();

  useEffect(() => {
    setSearchPlaceholder(placeholder);
    return () => setSearchPlaceholder(null);
  }, [setSearchPlaceholder, placeholder]);

  return search;
}
