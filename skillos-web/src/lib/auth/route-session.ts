import "server-only";

import { StatusCodes } from "http-status-codes";
import { ApiError } from "@/services/errors";
import { refreshSession } from "@/lib/auth/refresh";
import {
  isAccessTokenExpired,
  isRefreshTokenExpired,
  readSession,
  sessionFromLogin,
  writeSessionCookie,
  type Session,
} from "@/lib/auth/session";
import { tokenHttp } from "@/api/transports/upstream";
import type { Http } from "@/api/core/http";
import type { NextResponse } from "next/server";

export interface RouteSession {
  session: Session;
  rotated: boolean;
}

/** Read the session for a Route Handler and rotate it before using an expired access token. */
export async function getRouteSession(): Promise<RouteSession | null> {
  const current = await readSession();
  if (!current || isRefreshTokenExpired(current)) return null;
  if (!isAccessTokenExpired(current)) return { session: current, rotated: false };

  try {
    const refreshed = await refreshSession(current.refreshToken);
    return { session: sessionFromLogin(refreshed), rotated: true };
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === StatusCodes.UNAUTHORIZED || error.status === StatusCodes.BAD_REQUEST)
    ) {
      return null;
    }
    throw error;
  }
}

/**
 * Execute a backend operation with an authenticated RouteSession.
 * If the access token has expired and .NET returns 401 Unauthorized, automatically
 * refreshes the session once using the refresh token, retries the operation,
 * and updates routeSession so the new tokens are persisted onto the response.
 */
export async function executeWithRouteSession<T>(
  routeSession: RouteSession,
  action: (http: Http) => Promise<T>
): Promise<T> {
  const http = tokenHttp(routeSession.session.token);
  try {
    return await action(http);
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === StatusCodes.UNAUTHORIZED &&
      !isRefreshTokenExpired(routeSession.session)
    ) {
      // 1. Catch refresh failures separately: if refresh itself fails, rethrow the original 401 error.
      let refreshed;
      try {
        refreshed = await refreshSession(routeSession.session.refreshToken);
      } catch {
        throw error;
      }

      // 2. Refresh succeeded: update routeSession so rotated tokens are persisted on the response.
      routeSession.session = sessionFromLogin(refreshed);
      routeSession.rotated = true;

      // 3. Retry OUTSIDE the refresh try/catch block so the retry's actual error (e.g. 403 Forbidden
      // or 401 Unauthorized) propagates directly to the route handler rather than being masked as 401.
      const retryHttp = tokenHttp(routeSession.session.token);
      return await action(retryHttp);
    }
    throw error;
  }
}

/** Persist a rotated refresh-token pair on the response that uses it. */
export function persistRouteSession(response: NextResponse, routeSession: RouteSession): NextResponse {
  if (routeSession.rotated) writeSessionCookie(response.cookies, routeSession.session);
  return response;
}
