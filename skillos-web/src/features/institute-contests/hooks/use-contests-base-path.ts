"use client";

import { usePathname } from "next/navigation";
import { ADMIN_CONTESTS_PATH, INSTITUTE_CONTESTS_PATH, MENTOR_CONTESTS_PATH } from "@/lib/routes";

/**
 * Returns `/admin/contests`, `/mentor/contests`, or `/institute-admin/contests`
 * so shared contest screens preserve the active console's URL prefix.
 */
export function useContestsBasePath(): string {
  const pathname = usePathname();
  if (pathname.startsWith(ADMIN_CONTESTS_PATH)) return ADMIN_CONTESTS_PATH;
  if (pathname.startsWith(MENTOR_CONTESTS_PATH)) return MENTOR_CONTESTS_PATH;
  return INSTITUTE_CONTESTS_PATH;
}
