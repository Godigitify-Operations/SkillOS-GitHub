/**
 * The app's fixed destinations, as constants rather than as literals scattered through the code.
 *
 * `HOME_PATH` is the one that earns a file. Several places decide where a signed-in learner lands —
 * the route guard, the password sign-in, the Google callback, the wordmark in two shells, and the
 * sidebar's Home row — and moving it while missing one of them does not fail loudly. It strands
 * somebody on a 404, or on a redirect loop, in a flow nobody re-tests.
 */
export const STUDENT_DASHBOARD_PATH = "/students/dashboard";

/**
 * The app's fixed home destination.
 * Points to the Student Portal Dashboard (/students/dashboard).
 */
export const HOME_PATH = STUDENT_DASHBOARD_PATH;

/** Unified Authentication root path */
export const AUTH_PATH = "/auth";

/** Standardized Auth URLs */
export const SIGN_IN_PATH = "/auth?mode=signin";
export const REGISTER_PATH = "/auth?mode=signup";
export const ONBOARDING_PATH = "/onboarding";
export const COURSES_PATH = "/courses";
export const STUDENT_COURSES_PATH = "/students/courses";
export const CODE_STUDIO_PATH = "/code-studio";
export const STUDENT_CODE_STUDIO_PATH = "/students/code-studio";
export const STUDENT_PROBLEM_SOLVING_PATH = "/students/code-studio/problem-solving";
export const STUDENT_COLLABORATE_PATH = "/students/collaborate";
export const STUDENT_COLLABORATORS_PATH = "/students/code-studio/collaborators";

/** Dedicated Password Recovery Routes */
export const FORGOT_PASSWORD_PATH = "/forgot-password";
export const CREATE_PASSWORD_PATH = "/create-password";

/** Legacy route aliases preserved for backwards compatibility */
export const LEGACY_SIGN_IN_PATH = "/signin";
export const LEGACY_REGISTER_PATH = "/register";
export const LEGACY_FORGOT_PASSWORD_PATH = "/forget-password";

/**
 * The marketing landing page. Both signed-out and signed-in visitors may see it — it is the first
 * path that is neither protected nor signed-out-only; see `MARKETING_PATHS` in `proxy.ts`.
 *
 * Named `LANDING_PATH` rather than `HOME_PATH` because that name is the *portal's* home. The site
 * header's wordmark points here; the portal sidebar's points at `HOME_PATH`.
 */
export const LANDING_PATH = "/";

/**
 * The admin console's home, and the prefix every one of its screens hangs off.
 *
 * `proxy.ts` chooses this path when effective permissions include AdminDashboard View. Users who hold
 * another console menu without that grant land on their first permitted console route.
 */
export const ADMIN_PATH = "/admin";
export const INSTITUTE_ADMIN_PATH = "/institute-admin";
export const INSTITUTE_COURSES_PATH = "/institute-admin/courses";
export const INSTITUTE_STUDENTS_PATH = "/institute-admin/students";
export const INSTITUTE_CONTESTS_PATH = "/institute-admin/contests";

export function instituteContestMonitorPath(slug: string): string {
  return `${INSTITUTE_CONTESTS_PATH}/${encodeURIComponent(slug)}`;
}

export function instituteContestEditPath(slug: string): string {
  return `${INSTITUTE_CONTESTS_PATH}/${encodeURIComponent(slug)}/edit`;
}
