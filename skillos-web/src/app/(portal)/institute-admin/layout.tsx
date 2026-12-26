"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AccessGate } from "@/components/shared/access-gate";
import { useSession } from "@/lib/auth/use-session";
import { toMentorPortalRoute } from "@/lib/routes";
import { MenuType } from "@/services/types/enums";

/**
 * Hides the institute console from users without the Courses grant.
 * SkillOS Mentors have no access to institute routes, and batch-scoped instructors
 * are redirected to `/mentor/...` so they never see `/institute-admin` in the URL.
 */
export default function InstituteAdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isSkillOsMentor, isBatchScopedInstructor, isLoading } = useSession();

  useEffect(() => {
    if (!isLoading && isBatchScopedInstructor && !isSkillOsMentor && pathname) {
      const target = toMentorPortalRoute(pathname);
      const search = typeof window !== "undefined" ? window.location.search : "";
      router.replace(search ? `${target}${search}` : target);
    }
  }, [isLoading, isBatchScopedInstructor, isSkillOsMentor, pathname, router]);

  if (isLoading) return null;

  if (isSkillOsMentor) {
    return <p role="alert" className="p-6">You do not have access to this page.</p>;
  }

  if (isBatchScopedInstructor) {
    return null;
  }

  return <AccessGate menu={MenuType.InstituteCourses}>{children}</AccessGate>;
}
