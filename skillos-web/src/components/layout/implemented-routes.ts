import {
  ADMIN_PATH,
  ADMIN_COURSES_PATH,
  ADMIN_PROGRAMMES_PATH,
  ADMIN_STUDENTS_PATH,
  ADMIN_BATCHES_PATH,
  ADMIN_CONTESTS_PATH,
  ADMIN_SUBMISSIONS_PATH,
  ADMIN_INSTITUTES_PATH,
  CODE_STUDIO_PATH,
  CODE_STUDIO_PROBLEM_SOLVING_PATH,
  COMPILER_PATH,
  CODE_STUDIO_COLLABORATORS_PATH,
  COLLABORATE_PATH,
  COURSES_PATH,
  DASHBOARD_PATH,
  HOME_PATH,
  INSTITUTE_ADMIN_PATH,
  INSTITUTE_PROGRAMMES_PATH,
  INSTITUTE_COURSES_PATH,
  INSTITUTE_STUDENTS_PATH,
  LEGACY_STUDENT_DASHBOARD_PATH,
  INSTITUTE_CONTESTS_PATH,
  INSTITUTE_REPORTS_PATH,
  INSTITUTE_SUBMISSIONS_PATH,
  MENTOR_PATH,
  MENTOR_PROGRAMMES_PATH,
  MENTOR_COURSES_PATH,
  MENTOR_STUDENTS_PATH,
  MENTOR_CONTESTS_PATH,
  MENTOR_REPORTS_PATH,
  MENTOR_SUBMISSIONS_PATH,
  STUDENT_CONTESTS_PATH,
  STUDENT_LEADERBOARD_PATH,
  STUDENT_SKILL_PASSPORT_PATH,
  STUDENT_SUBMISSIONS_PATH,
  STUDENT_SETTINGS_PATH,
} from "@/lib/routes";

/**
 * The paths this app has pages for.
 *
 * **Whether a screen exists is client knowledge, not server knowledge.** The API says which menus a
 * user may see and where each one points; only this build knows whether a page answers at that
 * path. Keeping the list here means shipping a screen is one line in this file rather than a
 * database migration — and a menu seeded ahead of its screen renders as a "coming soon" row instead
 * of a link to a 404.
 *
 * Add a path the moment its `page.tsx` lands. Remove one only when the page goes.
 */
export const IMPLEMENTED_ROUTES: ReadonlySet<string> = new Set([
  HOME_PATH,
  DASHBOARD_PATH,
  ADMIN_PATH,
  ADMIN_COURSES_PATH,
  ADMIN_PROGRAMMES_PATH,
  ADMIN_STUDENTS_PATH,
  ADMIN_BATCHES_PATH,
  ADMIN_CONTESTS_PATH,
  ADMIN_SUBMISSIONS_PATH,
  ADMIN_INSTITUTES_PATH,
  "/admin/mentors",
  COURSES_PATH,
  CODE_STUDIO_PATH,
  CODE_STUDIO_PROBLEM_SOLVING_PATH,
  COMPILER_PATH,
  CODE_STUDIO_COLLABORATORS_PATH,
  COLLABORATE_PATH,
  LEGACY_STUDENT_DASHBOARD_PATH,
  STUDENT_CONTESTS_PATH,
  STUDENT_LEADERBOARD_PATH,
  STUDENT_SKILL_PASSPORT_PATH,
  STUDENT_SUBMISSIONS_PATH,
  STUDENT_SETTINGS_PATH,
  INSTITUTE_ADMIN_PATH,
  INSTITUTE_PROGRAMMES_PATH,
  INSTITUTE_COURSES_PATH,
  INSTITUTE_STUDENTS_PATH,
  INSTITUTE_CONTESTS_PATH,
  INSTITUTE_REPORTS_PATH,
  INSTITUTE_SUBMISSIONS_PATH,
  "/institute-admin/settings",
  "/institute-admin/activity",
  MENTOR_PATH,
  MENTOR_PROGRAMMES_PATH,
  MENTOR_COURSES_PATH,
  MENTOR_STUDENTS_PATH,
  MENTOR_CONTESTS_PATH,
  MENTOR_REPORTS_PATH,
  MENTOR_SUBMISSIONS_PATH,
  "/mentor/settings",
  "/mentor/activity",
  "/settings/account",
  "/settings/notifications",
  "/settings/privacy",
]);

export function hasPage(route: string | null): route is string {
  if (route === null) return false;
  const basePath = route.split("?")[0] ?? route;
  return IMPLEMENTED_ROUTES.has(basePath);
}
