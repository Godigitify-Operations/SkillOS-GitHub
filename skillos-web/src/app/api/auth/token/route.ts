import { NextResponse } from "next/server";
import { StatusCodes } from "http-status-codes";
import { ApiError } from "@/services/errors";
import { refreshSession } from "@/lib/auth/refresh";
import {
  clearSessionCookie,
  isAccessTokenExpired,
  isRefreshTokenExpired,
  readSession,
  sessionFromLogin,
  toAccessTokenResponse,
  writeSessionCookie,
  type Session,
} from "@/lib/auth/session";

/**
 * Hands the browser a short-lived ACCESS token, so that everything else it does can go straight to
 * the .NET API instead of through this server.
 *
 * This route is what replaced `/api/proxy/[...path]`. That one attached the bearer to every single
 * request, which meant every request paid a second hop — browser → Next.js worker → API — and the
 * two apps share one B1 worker, so the hop was not just a network leg but CPU contention with the
 * page render. This is the same job done once per token lifetime instead of once per call.
 *
 * **The refresh token never leaves this server.** Only the access token is returned. The httpOnly
 * cookie remains the durable credential and is still the only thing that survives a reload, so the
 * blast radius of a compromised page is one ≤60-minute token rather than a 7-day session — see
 * docs/04-auth.md § What the browser now holds.
 *
 *   GET   the current access token, refreshing only if it has expired. The ordinary call.
 *   POST  force a rotation regardless of expiry. For the reactive 401 — the token looked valid and
 *         the API disagreed, e.g. the signing key was rotated server-side — which is exactly what
 *         the proxy used to do before retrying, and the only reason a second verb exists here.
 *
 * Either way a rotated pair is written back to the cookie on this response, which is the whole
 * reason this has to be a Route Handler: a Server Component cannot set cookies.
 */

export const dynamic = "force-dynamic";

function unauthorized(message: string) {
  const res = NextResponse.json({ message }, { status: StatusCodes.UNAUTHORIZED });
  // The session is unrecoverable, so the cookie is dead weight that would keep proxy.ts believing
  // the user is signed in and bouncing them off /signin.
  clearSessionCookie(res.cookies);
  return res;
}

async function handle(force: boolean) {
  const session = await readSession();

  if (!session) return unauthorized("Authentication required");
  if (isRefreshTokenExpired(session)) return unauthorized("Your session has expired. Please sign in again.");

  let active: Session = session;
  let rotated = false;

  if (force || isAccessTokenExpired(session)) {
    try {
      // Single-flight, keyed by the refresh token: the API rotates it on every use, so two
      // concurrent refreshes with the same token leave one caller holding a dead one.
      active = sessionFromLogin(await refreshSession(session.refreshToken));
      rotated = true;
    } catch (error) {
      // USER_011 / USER_012 — the refresh token is gone or already spent. Nothing to do but sign in.
      if (
        error instanceof ApiError &&
        (error.status === StatusCodes.UNAUTHORIZED || error.status === StatusCodes.BAD_REQUEST)
      ) {
        return unauthorized("Your session has expired. Please sign in again.");
      }
      throw error;
    }
  }

  // `no-store` explicitly, not just by convention: a bearer token in a shared cache would be handed
  // to the next person through it.
  const res = NextResponse.json(toAccessTokenResponse(active), {
    headers: { "Cache-Control": "no-store" },
  });
  if (rotated) writeSessionCookie(res.cookies, active);
  return res;
}

export const GET = () => handle(false);
export const POST = () => handle(true);
