import { AccessGate } from "@/components/shared/access-gate";
import { MenuType } from "@/services/types/enums";

/**
 * Hides the institute console from users without the Courses grant. A UX convenience only — every
 * institute endpoint enforces `[SkillOSAccess]` itself. Signed-in institute admins are sent here by
 * `lib/auth/landing-proxy.ts` (their first Console menu), so no client-side redirect is needed.
 */
export default function InstituteAdminLayout({ children }: { children: React.ReactNode }) {
  return <AccessGate menu={MenuType.InstituteCourses}>{children}</AccessGate>;
}
