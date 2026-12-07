"use client";

import { usePathname } from "next/navigation";
import { ADMIN_COURSES_PATH, INSTITUTE_COURSES_PATH } from "@/lib/routes";

/**
 * Returns `/admin/courses` when inside the SuperAdmin console and `/institute-admin/courses`
 * when inside the Institute Admin console, so shared course management screens preserve the
 * active console's URL prefix.
 */
export function useCoursesBasePath(): string {
  const pathname = usePathname();
  return pathname.startsWith(ADMIN_COURSES_PATH)
    ? ADMIN_COURSES_PATH
    : INSTITUTE_COURSES_PATH;
}
