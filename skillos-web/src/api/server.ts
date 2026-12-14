import "server-only";

import { StatusCodes } from "http-status-codes";
import { createAnonymousAuthApi, createAuthApi } from "@/services/auth-api";
import { createCohortsApi } from "@/services/cohorts-api";
import { createInstituteSubmissionsApi } from "@/services/institute-submissions-api";
import { createLearnerCoursesApi } from "@/services/learner-courses-api";
import { createLearnerSubmissionsApi } from "@/services/learner-submissions-api";
import { createCoursesApi } from "@/services/courses-api";
import { createGoogleApi } from "@/services/google-api";
import { createGitHubApi } from "@/services/github-api";
import { createOnboardingApi } from "@/services/onboarding-api";
import { createProgrammesApi } from "@/services/programmes-api";
import { createRegistrationApi } from "@/services/registration-api";
import { createSkillPassportApi } from "@/services/skill-passport-api";
import { createInvitationApi } from "@/services/institute-students-api";
import { ApiError } from "@/services/errors";
import type { LoginResponse } from "@/services/types/auth-types";
import { anonymousHttp, sessionHttp, tokenHttp } from "./transports/upstream";

/**
 * The server's wired service layer:
 *
 *   const api = await serverApi();
 *   const me  = (await api.auth.myPermissions()).data;
 *
 * The services are the same modules the browser uses — only the transport differs, so an endpoint,
 * its types and its querystring encoding are written once. Adding a feature is one line here and one
 * in api/client.ts.
 *
 * The only entry point to the server side of the API layer: `transports/upstream.ts` is private to
 * it and everything it exposes is re-exported below.
 */

/**
 * A function you `await`, not a constant — it reads the CURRENT request's cookie.
 *
 * Throws `SessionExpiredError` when that cookie is missing or too stale; Next.js can't rotate it
 * mid-render, so callers `redirect("/signin?next=…")` instead.
 */
export async function serverApi() {
  const http = await sessionHttp();
  return {
    learnerCourses: createLearnerCoursesApi(http),
    learnerSubmissions: createLearnerSubmissionsApi(http),
    instituteSubmissions: createInstituteSubmissionsApi(http),
    auth: createAuthApi(http),
    onboarding: createOnboardingApi(http),
    programmes: createProgrammesApi(http),
    skillPassports: createSkillPassportApi(http),
  };
}

/**
 * The same services, authenticated as a token handed in rather than read from the cookie.
 *
 * For the one moment `serverApi()` cannot serve: inside the sign-in and Google-callback routes, where
 * the session exists as a value but no cookie has been written yet, so `readSession()` would answer
 * with the *previous* request's session or nothing at all.
 */
export function apiAs(token: string) {
  const http = tokenHttp(token);
  return {
    learnerCourses: createLearnerCoursesApi(http),
    learnerSubmissions: createLearnerSubmissionsApi(http),
    instituteSubmissions: createInstituteSubmissionsApi(http),
    auth: createAuthApi(http),
    onboarding: createOnboardingApi(http),
    programmes: createProgrammesApi(http),
    skillPassports: createSkillPassportApi(http),
  };
}

/**
 * No bearer — the credential endpoints and the registration ones.
 *
 * Not in `api/client.ts` because the browser's transport attaches an access token these calls exist
 * to obtain, and because their answer is a token pair whose refresh half must land in an httpOnly
 * cookie. The browser reaches them through the route handlers in `app/api/auth/`, which forward to
 * exactly these functions.
 */
export const anonymousApi = {
  auth: createAnonymousAuthApi(anonymousHttp()),
  registration: createRegistrationApi(anonymousHttp()),
  google: createGoogleApi(anonymousHttp()),
  github: createGitHubApi(anonymousHttp()),
  courses: createCoursesApi(anonymousHttp()),
  invitation: createInvitationApi(anonymousHttp()),
  skillPassports: (() => {
    const { getPublicByHandle } = createSkillPassportApi(anonymousHttp());
    return { getPublicByHandle };
  })(),
  cohorts: (() => {
    const { getPublicBySlug } = createCohortsApi(anonymousHttp());
    return { getPublicBySlug };
  })(),
};

// ---------------------------------------------------------------------------
// Session bootstrap — the login route and the refresh single-flight
// ---------------------------------------------------------------------------

function requireSession(data: LoginResponse | undefined, what: string): LoginResponse {
  if (!data) {
    throw new ApiError({ status: StatusCodes.INTERNAL_SERVER_ERROR, message: `${what} returned no session.` });
  }
  return data;
}

export async function apiLogin(userName: string, password: string): Promise<LoginResponse> {
  const response = await anonymousApi.auth.login({ userName, password });
  return requireSession(response.data, "Login");
}

export async function apiRefresh(refreshToken: string): Promise<LoginResponse> {
  const response = await anonymousApi.auth.refresh({ refreshToken });
  return requireSession(response.data, "Refresh");
}

export { SessionExpiredError, anonymousHttp, sessionHttp } from "./transports/upstream";
