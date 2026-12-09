"use client";

import { usePathname } from "next/navigation";
import { ADMIN_CONTESTS_PATH, INSTITUTE_CONTESTS_PATH } from "@/lib/routes";

/**
 * Returns `/admin/contests` when inside the SuperAdmin console and `/institute-admin/contests`
 * when inside the Institute Admin console, so shared contest screens preserve the active console's
 * URL prefix.
 */
export function useContestsBasePath(): string {
  const pathname = usePathname();
  return pathname.startsWith(ADMIN_CONTESTS_PATH)
    ? ADMIN_CONTESTS_PATH
    : INSTITUTE_CONTESTS_PATH;
}
