"use client";

import { usePathname } from "next/navigation";
import { ADMIN_COURSES_PATH, INSTITUTE_COURSES_PATH, MENTOR_COURSES_PATH } from "@/lib/routes";

/**
 * Returns `/admin/courses`, `/mentor/courses`, or `/institute-admin/courses`
 * so shared course management screens preserve the active console's URL prefix.
 */
export function useCoursesBasePath(): string {
  const pathname = usePathname();
  if (pathname.startsWith(ADMIN_COURSES_PATH)) return ADMIN_COURSES_PATH;
  if (pathname.startsWith(MENTOR_COURSES_PATH)) return MENTOR_COURSES_PATH;
  return INSTITUTE_COURSES_PATH;
}
