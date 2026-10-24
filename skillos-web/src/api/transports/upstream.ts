import "server-only";

import { headers as requestHeaders } from "next/headers";
import { StatusCodes } from "http-status-codes";
import { env } from "@/env";
import { isAccessTokenExpired, isRefreshTokenExpired, readSession } from "@/lib/auth/session";
import { createHttp, type Http } from "../core/http";
import type { Transport } from "../core/transport";

/**
 * Targets `{API_BASE_URL}/api` — the SERVER's route to the .NET API. (The browser has its own now:
 * `transports/direct.ts`. What is unique here is the credential, not the destination.)
 *
 * Server-to-server, so no `Origin` header and no CORS. `import "server-only"` is a build-time guard:
 * if a Client Component ever reaches this module the build fails rather than shipping the session
 * handling — and the refresh token with it — to the browser.
 */

function upstreamTransport(options: { token?: string; acceptLanguage?: string } = {}): Transport {
  return {
    baseUrl: `${env.apiBaseUrl}/api`,
    headers: (hasBody, isFormData): Record<string, string> => {
      const headers: Record<string, string> = { Accept: "application/json" };
      if (options.token) headers.Authorization = `Bearer ${options.token}`;
      // Lets the API localize error messages via its IStringLocalizer.
      if (options.acceptLanguage) headers["Accept-Language"] = options.acceptLanguage;
      if (hasBody && !isFormData) headers["Content-Type"] = "application/json";
      return headers;
    },
    // Per-user authenticated data. Caching would risk serving one user's rows to another.
    cache: "no-store",
    // 503, not the browser's 0: a Route Handler re-emits `error.status`, and
    // NextResponse.json({ status: 0 }) is a RangeError.
    networkError: {
      status: StatusCodes.SERVICE_UNAVAILABLE,
      code: "API_UNREACHABLE",
      message: `Could not reach the SkillOS API at ${env.apiBaseUrl}. Is it running?`,
    },
  };
}

/** Unauthenticated — login, refresh, and the anonymous endpoints. */
export function anonymousHttp(): Http {
  return createHttp(upstreamTransport());
}

/**
 * Authenticated as a token passed in, rather than as the current request's cookie.
 *
 * There is exactly one situation that needs this and it is worth naming, because otherwise
 * `sessionHttp()` is always the right answer: the sign-in and Google-callback routes hold a brand-new
 * session as a *value*, and the cookie carrying it goes out on the response they have not sent yet.
 * `readSession()` in that moment reads the request that arrived unauthenticated.
 *
 * Not exported from `api/server.ts` directly — go through `apiAs(token)`, which wires the services.
 */
export function tokenHttp(token: string): Http {
  return createHttp(upstreamTransport({ token }));
}

/** The session cookie is missing, unusable, or too stale to use without rotating it. */
export class SessionExpiredError extends Error {
  constructor(message = "Your session has expired. Please sign in again.") {
    super(message);
    this.name = "SessionExpiredError";
  }
}

/**
 * Authenticated `Http` for the CURRENT request. A function, not a constant — every request has a
 * different cookie.
 *
 * **Refuses an expired access token instead of refreshing it.** Next.js cannot set cookies during a
 * Server Component render, and the API rotates the refresh token on every use — so refreshing here
 * would spend the old token with nowhere to persist the new one, silently signing the user out on
 * their next request. Callers catch SessionExpiredError and `redirect("/signin")`.
 *
 * The browser path has no such limit: `/api/auth/token` is a Route Handler and can write the rotated
 * cookie back.
 */
export async function sessionHttp(): Promise<Http> {
  const session = await readSession();
  if (!session || isRefreshTokenExpired(session) || isAccessTokenExpired(session)) {
    throw new SessionExpiredError();
  }
  const acceptLanguage = (await requestHeaders()).get("accept-language") ?? undefined;
  return createHttp(upstreamTransport({ token: session.token, acceptLanguage }));
}
