import { createActivityLogsApi } from "@/services/activity-logs-api";
import { createAdminInstitutesApi } from "@/services/admin-institutes-api";
import { createAdminLearnersApi } from "@/services/admin-learners-api";
import { createAdminMentorsApi } from "@/services/admin-mentors-api";
import { createAuthApi } from "@/services/auth-api";
import { createCodeStudioApi } from "@/services/code-studio-api";
import { createCohortsApi } from "@/services/cohorts-api";
import { createLearnerCoursesApi } from "@/services/learner-courses-api";
import { createLearnerSubmissionsApi } from "@/services/learner-submissions-api";
import { createCoursesApi } from "@/services/courses-api";
import { createInstituteContestsApi } from "@/services/institute-contests-api";
import { createInstituteCoursesApi } from "@/services/institute-courses-api";
import { createInstituteDashboardApi } from "@/services/institute-dashboard-api";
import { createInstituteReportsApi } from "@/services/institute-reports-api";
import { createInstituteSubmissionsApi } from "@/services/institute-submissions-api";
import { createProgrammesApi } from "@/services/programmes-api";
import { createInstituteStudentsApi, createInvitationApi } from "@/services/institute-students-api";
import { createInstitutionsApi } from "@/services/institutions-api";
import { createLearnerContestsApi } from "@/services/learner-contests-api";
import { createNotificationsApi } from "@/services/notifications-api";
import { createOnboardingApi } from "@/services/onboarding-api";
import { createRegistrationApi } from "@/services/registration-api";
import { createSkillPassportApi } from "@/services/skill-passport-api";
import { createTechRolesApi } from "@/services/tech-roles-api";
import { createCareerRoadmapsApi } from "@/services/career-roadmaps-api";
import { directHttp, publicDirectHttp } from "./transports/direct";

/**
 * The browser's wired service layer:
 *
 *   import { api } from "@/api/client";
 *   api.auth.myPermissions()
 *
 * These calls go STRAIGHT to the .NET API — no hop through this Next.js app. `directHttp` attaches
 * a short-lived access token fetched once from `/api/auth/token`; see `transports/direct.ts` for
 * what that replaced and what it costs.
 *
 * This file and `api/server.ts` are the only two that know which transport is in use — that is what
 * keeps `server-only` modules out of the client bundle. Feature services import neither.
 *
 * No `auth.login` / `auth.refresh` here: those go to the .NET API with no bearer and their answer is
 * a token pair that must land in an httpOnly cookie, which only a server response can set. So they
 * only make sense on the server (`anonymousApi`). The browser's sign-in is `appLogin`.
 *
 * Adding a feature is one line here and one in api/server.ts.
 */
export const api = {
  learnerCourses: createLearnerCoursesApi(directHttp),
  learnerSubmissions: createLearnerSubmissionsApi(directHttp),
  auth: createAuthApi(directHttp),
  onboarding: createOnboardingApi(directHttp),
  courses: createCoursesApi(directHttp),
  instituteCourses: createInstituteCoursesApi(directHttp),
  programmes: createProgrammesApi(directHttp),
  instituteContests: createInstituteContestsApi(directHttp),
  instituteDashboard: createInstituteDashboardApi(directHttp),
  instituteReports: createInstituteReportsApi(directHttp),
  instituteSubmissions: createInstituteSubmissionsApi(directHttp),
  adminInstitutes: createAdminInstitutesApi(directHttp),
  adminMentors: createAdminMentorsApi(directHttp),
  activityLogs: createActivityLogsApi(directHttp),
  instituteStudents: createInstituteStudentsApi(directHttp),
  adminLearners: createAdminLearnersApi(directHttp),
  cohorts: createCohortsApi(directHttp),
  skillPassports: createSkillPassportApi(directHttp),
  learnerContests: createLearnerContestsApi(directHttp),
  codeStudio: createCodeStudioApi(directHttp),
  notifications: createNotificationsApi(directHttp),
};

/**
 * The same, for the endpoints that take no bearer — `publicDirectHttp` sends no credential, so these
 * work before a session exists.
 *
 * **`register` is withheld on purpose, not overlooked.** `createRegistrationApi` returns all three
 * calls and only two are listed: the third answers with a token pair whose refresh half must land in
 * an httpOnly cookie, which no browser response can do. It stays at `/api/auth/register` on this
 * app. Destructuring the whole object here would put a working-looking `publicApi.registration
 * .register` in reach that signs nobody in.
 */
export const publicApi = {
  registration: (() => {
    const { sendCode, verifyCode, resetPassword } = createRegistrationApi(publicDirectHttp);
    return { sendCode, verifyCode, resetPassword };
  })(),
  // Only the anonymous call: the profile calls need a bearer, which this transport never sends.
  onboarding: (() => {
    const { getOptions } = createOnboardingApi(publicDirectHttp);
    return { getOptions };
  })(),
  courses: createCoursesApi(publicDirectHttp),
  institutions: createInstitutionsApi(publicDirectHttp),
  techRoles: createTechRolesApi(publicDirectHttp),
  careerRoadmaps: createCareerRoadmapsApi(publicDirectHttp),
  invitation: createInvitationApi(publicDirectHttp),
  skillPassports: (() => {
    const { getPublicByHandle } = createSkillPassportApi(publicDirectHttp);
    return { getPublicByHandle };
  })(),
  cohorts: (() => {
    const { getPublicBySlug } = createCohortsApi(publicDirectHttp);
    return { getPublicBySlug };
  })(),
};
