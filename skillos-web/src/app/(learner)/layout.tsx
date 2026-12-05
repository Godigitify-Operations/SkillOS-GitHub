import { LearnerShell } from "@/components/layout/learner-shell";

/**
 * Shared layout for the learner portal screens that use the standard sidebar + topbar shell:
 * Dashboard, Courses, Code Studio (+ Collaborators) and Skill Passport.
 *
 * A route group, so URLs are unchanged. Layouts persist across client navigations, which is the
 * point: the shell mounts once instead of once per page. Screens with their own full-screen shell
 * (course details, the problem-solving editor, the collaborative workspace, onboarding) stay outside
 * this group on purpose.
 *
 * No auth check here — `proxy.ts` redirects anonymous users, and the API enforces the real boundary.
 */
export default function LearnerLayout({ children }: { children: React.ReactNode }) {
  return <LearnerShell>{children}</LearnerShell>;
}
