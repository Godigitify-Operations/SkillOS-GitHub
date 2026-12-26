/**
 * The app's fixed destinations, as constants rather than as literals scattered through the code.
 *
 * `HOME_PATH` is the one that earns a file. Several places decide where a signed-in learner lands —
 * the route guard, the password sign-in, the Google callback, the wordmark in two shells, and the
 * sidebar's Home row — and moving it while missing one of them does not fail loudly. It strands
 * somebody on a 404, or on a redirect loop, in a flow nobody re-tests.
 */
/** Canonical Shared Dashboard path */
export const DASHBOARD_PATH = "/dashboard";

/**
 * The app's fixed home destination.
 * Points to the canonical shared Dashboard (/dashboard).
 */
export const HOME_PATH = DASHBOARD_PATH;

/** Legacy alias preserved for backwards compatibility */
export const LEGACY_STUDENT_DASHBOARD_PATH = "/students/dashboard";
export const LEGACY_STUDENTS_PREFIX = "/students";

/** Unified Authentication root path */
export const AUTH_PATH = "/auth";

/** Builds a `/auth?mode=...` URL from a mode constant. */
export function authModePath(mode: "signin" | "signup"): string {
  return `${AUTH_PATH}?mode=${mode}`;
}

/** Standardized Auth URLs */
export const SIGN_IN_PATH = authModePath("signin");
export const REGISTER_PATH = authModePath("signup");
export const ONBOARDING_PATH = "/onboarding";

/** Builds `/onboarding?step=...` for onboarding flow steps. */
export function onboardingStepPath(step: "education" | "skills" | "ready"): string {
  return `${ONBOARDING_PATH}?step=${step}`;
}

export const AUTH_ACTIVATE_API_PATH = "/api/auth/activate";
export const COURSES_PATH = "/courses";
export const CODE_STUDIO_PATH = "/code-studio";
export const CODE_STUDIO_PROBLEM_SOLVING_PATH = "/code-studio/problem-solving";
export const COMPILER_PATH = "/compiler";
export const CODE_STUDIO_COLLABORATORS_PATH = "/code-studio/collaborators";
export const COLLABORATE_PATH = "/collaborate";
export const STUDENT_SKILL_PASSPORT_PATH = "/skill-passport";
export const STUDENT_CONTESTS_PATH = "/contests";
export const STUDENT_LEADERBOARD_PATH = "/leaderboard";
export const STUDENT_SUBMISSIONS_PATH = "/submissions";
export function studentSubmissionPath(id: string): string {
  return `${STUDENT_SUBMISSIONS_PATH}/${encodeURIComponent(id)}`;
}
export const STUDENT_SETTINGS_PATH = "/settings";
export const NOTIFICATIONS_PATH = "/notifications";
export const PUBLIC_PASSPORT_BASE_PATH = "/passport";

/** Builds `/courses/{slug}` when a course slug is provided, otherwise `/courses`. */
export function courseDetailsPath(slug?: string | null): string {
  return slug ? `${COURSES_PATH}/${slug}` : COURSES_PATH;
}

/** Builds `/code-studio/problem-solving` with optional query parameters. */
export function problemSolvingPath(params?: Record<string, string | undefined>): string {
  if (!params) return CODE_STUDIO_PROBLEM_SOLVING_PATH;
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      search.set(key, value);
    }
  }
  const query = search.toString();
  return query ? `${CODE_STUDIO_PROBLEM_SOLVING_PATH}?${query}` : CODE_STUDIO_PROBLEM_SOLVING_PATH;
}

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
export const ADMIN_COURSES_PATH = "/admin/courses";
export const ADMIN_PROGRAMMES_PATH = "/admin/programmes";
export const ADMIN_STUDENTS_PATH = "/admin/students";
export const ADMIN_BATCHES_PATH = "/admin/batches";
export const ADMIN_CONTESTS_PATH = "/admin/contests";
export const ADMIN_SUBMISSIONS_PATH = "/admin/submissions";
export function adminSubmissionPath(id: string): string {
  return `${ADMIN_SUBMISSIONS_PATH}/${encodeURIComponent(id)}`;
}
export const ADMIN_INSTITUTES_PATH = "/admin/institutes";
export const ADMIN_NEW_INSTITUTE_PATH = "/admin/institutes/new";
export function adminInstitutePath(id: string): string {
  return `${ADMIN_INSTITUTES_PATH}/${encodeURIComponent(id)}`;
}
export function adminEditInstitutePath(id: string): string {
  return `${adminInstitutePath(id)}/edit`;
}
export const ADMIN_NEW_CONTEST_PATH = "/admin/contests/new";
export const INSTITUTE_ADMIN_PATH = "/institute-admin";
export const INSTITUTE_PROGRAMMES_PATH = "/institute-admin/programmes";
export const INSTITUTE_COURSES_PATH = "/institute-admin/courses";
export const INSTITUTE_NEW_COURSE_PATH = "/institute-admin/courses/new";
export const INSTITUTE_STUDENTS_PATH = "/institute-admin/students";
export const INSTITUTE_CONTESTS_PATH = "/institute-admin/contests";
export const INSTITUTE_REPORTS_PATH = "/institute-admin/reports";
export const INSTITUTE_SUBMISSIONS_PATH = "/institute-admin/submissions";

export const MENTOR_PATH = "/mentor";
export const MENTOR_PROGRAMMES_PATH = "/mentor/programmes";
export const MENTOR_COURSES_PATH = "/mentor/courses";
export const MENTOR_NEW_COURSE_PATH = "/mentor/courses/new";
export const MENTOR_STUDENTS_PATH = "/mentor/students";
export const MENTOR_CONTESTS_PATH = "/mentor/contests";
export const MENTOR_REPORTS_PATH = "/mentor/reports";
export const MENTOR_SUBMISSIONS_PATH = "/mentor/submissions";

export function toMentorPortalRoute(route: string): string {
  if (route === INSTITUTE_ADMIN_PATH) return MENTOR_PATH;
  if (route.startsWith(`${INSTITUTE_ADMIN_PATH}/`)) {
    return `${MENTOR_PATH}${route.slice(INSTITUTE_ADMIN_PATH.length)}`;
  }
  return route;
}
export function instituteSubmissionPath(id: string): string {
  return `${INSTITUTE_SUBMISSIONS_PATH}/${encodeURIComponent(id)}`;
}
export function mentorSubmissionPath(id: string): string {
  return `${MENTOR_SUBMISSIONS_PATH}/${encodeURIComponent(id)}`;
}

export function instituteReportPath(reportId: string): string {
  return `${INSTITUTE_REPORTS_PATH}/${encodeURIComponent(reportId)}`;
}

export function instituteNewCoursePath(params?: {
  programmeId?: number | null;
  batchId?: string | null;
}): string {
  if (!params) return INSTITUTE_NEW_COURSE_PATH;
  const search = new URLSearchParams();
  if (params.programmeId) {
    search.set("programmeId", String(params.programmeId));
  }
  if (params.batchId) {
    search.set("batchId", params.batchId);
  }
  const query = search.toString();
  return query ? `${INSTITUTE_NEW_COURSE_PATH}?${query}` : INSTITUTE_NEW_COURSE_PATH;
}

export function instituteBatchDetailPath(id: string): string {
  return `${INSTITUTE_STUDENTS_PATH}/${encodeURIComponent(id)}`;
}

export function contestMonitorPath(basePath: string, slug: string, contestId?: string): string {
  const path = `${basePath}/${encodeURIComponent(slug)}`;
  return contestId ? `${path}?contestId=${encodeURIComponent(contestId)}` : path;
}

export function contestDetailsPath(basePath: string, slug: string, contestId?: string): string {
  const path = `${basePath}/${encodeURIComponent(slug)}/details`;
  return contestId ? `${path}?contestId=${encodeURIComponent(contestId)}` : path;
}

export function contestEditPath(basePath: string, slug: string, contestId?: string): string {
  const path = `${basePath}/${encodeURIComponent(slug)}/edit`;
  return contestId ? `${path}?contestId=${encodeURIComponent(contestId)}` : path;
}
