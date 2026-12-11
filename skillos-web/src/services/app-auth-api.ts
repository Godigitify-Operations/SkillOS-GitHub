import { routesHttp } from "@/api/transports/app-routes";
import { clearAccessToken, primeAccessToken } from "@/lib/auth/access-token";
import { API_PATH } from "./apipath";
import { ApiError } from "./errors";
import type { GoogleAuthMode } from "./google-api";
import type { GitHubAuthMode } from "./github-api";
import type { AccessTokenResponse, ChangePasswordRequest, LoginRequest } from "./types/auth-types";

/**
 * Sign-in, password rotation, and sign-out — calls that go to THIS app's routes, not the .NET API directly.
 *
 * They live apart from `auth-api.ts` on purpose. `auth-api.ts` is pure and shared with the server;
 * these are browser-only, because only a browser has a session cookie for `/api/auth/*` to set and
 * clear. They are also the only users of `routesHttp` (see api/transports/app-routes.ts), whose
 * defining property is that it does NOT redirect on a 401 — here that means "wrong password", not
 * "session died".
 */

/** The login route's response body. */
export interface LoginResult {
  userId: string;
  /**
   * The access token for the session just created. Absent only if the route were to stop sending
   * one, in which case the first API call fetches it from `/api/auth/token` instead — a round trip,
   * not a failure.
   */
  accessToken?: AccessTokenResponse;
}

/**
 * Exchanges credentials for a session cookie, and holds on to the access token that came with it.
 *
 * Throws `ApiError` with the API's own message on failure. That message is identical for "no such
 * user" and "wrong password" (USER_009) by design, so an attacker can't enumerate accounts — show
 * it verbatim rather than trying to be more helpful.
 */
export async function appLogin(request: LoginRequest): Promise<LoginResult> {
  const response = await routesHttp.post<LoginResult, LoginRequest>(API_PATH.APP.SIGNIN, request);
  // The route answers a bare object; toEnvelope wraps it, so the payload is under `.data`.
  const result = response.data ?? { userId: "" };
  seedAccessToken(result.accessToken);
  return result;
}

export async function appLogout(): Promise<void> {
  try {
    await routesHttp.post(API_PATH.APP.LOGOUT);
  } finally {
    // Drop in-memory access token immediately
    clearAccessToken();
  }
}

/**
 * Changes the signed-in user's password through the Next.js route handler so the httpOnly
 * session cookie and in-memory access token are rotated together.
 */
export async function appChangePassword(request: ChangePasswordRequest): Promise<LoginResult> {
  const response = await routesHttp.post<LoginResult, ChangePasswordRequest>(
    API_PATH.APP.CHANGE_PASSWORD,
    request,
  );
  const result = response.data ?? { userId: "" };
  seedAccessToken(result.accessToken);
  return result;
}

/**
 * Puts a just-issued token into the in-memory store, so the first API call of the new session goes
 * straight to the .NET API rather than stopping at `/api/auth/token` on the way.
 *
 * Shared with `appRegister`, which establishes a session the same way.
 */
export function seedAccessToken(accessToken: AccessTokenResponse | undefined): void {
  if (accessToken) primeAccessToken(accessToken.token, accessToken.expiresAt);
}

/**
 * Begins a Google flow: asks the route handler for the authorization URL to send the browser to.
 *
 * The route handler is what remembers the `state` — in an httpOnly cookie this code cannot read —
 * so nothing here has to carry it between the two legs. `next` is remembered the same way, for the
 * full-page path where the opener is gone by the time the callback lands.
 *
 * Throws `ApiError` carrying the API's code: `EXT_001` means Google sign-in isn't configured here.
 */
export async function appStartGoogleAuth(
  mode: GoogleAuthMode,
  next?: string,
  /**
   * Whether a popup was opened for this attempt. Remembered server-side because the callback cannot
   * work it out: Google's COOP header can leave a popup with a null `window.opener`, making it
   * indistinguishable from a top-level navigation.
   */
  popup = false,
): Promise<string> {
  const response = await routesHttp.post<
    { authorizationUrl: string },
    { mode: GoogleAuthMode; next?: string; popup: boolean }
  >(API_PATH.APP.GOOGLE, { mode, next, popup });

  const url = response.data?.authorizationUrl;
  if (!url) {
    throw new ApiError({ status: 502, message: "We couldn't start Google sign-in. Please try again." });
  }
  return url;
}

/**
 * Begins a GitHub flow: asks the route handler for the authorization URL to send the browser to.
 *
 * Throws `ApiError` carrying the API's code: `EXT_005` means GitHub sign-in isn't configured here.
 */
export async function appStartGitHubAuth(
  mode: GitHubAuthMode,
  next?: string,
  popup = false,
): Promise<string> {
  const response = await routesHttp.post<
    { authorizationUrl: string },
    { mode: GitHubAuthMode; next?: string; popup: boolean }
  >(API_PATH.APP.GITHUB, { mode, next, popup });

  const url = response.data?.authorizationUrl;
  if (!url) {
    throw new ApiError({ status: 502, message: "We couldn't start GitHub sign-in. Please try again." });
  }
  return url;
}
