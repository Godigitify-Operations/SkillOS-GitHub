import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { refreshSession } from "@/lib/auth/refresh";
import { isAccessTokenExpired, sessionFromLogin, writeSessionCookie, type Session } from "@/lib/auth/session";
import { DASHBOARD_PATH, HOME_PATH } from "@/lib/routes";

/** Resolve the signed-in entry routes without adding API calls to every page navigation. */
export async function routeSignedInLanding(req: NextRequest, session: Session): Promise<NextResponse> {
  let active = session;
  let rotated = false;
  if (isAccessTokenExpired(active)) {
    try {
      active = sessionFromLogin(await refreshSession(active.refreshToken));
      rotated = true;
    } catch {
      return NextResponse.next();
    }
  }

  const pathname = req.nextUrl.pathname;
  const landing = await landingPath();
  const next = pathname === HOME_PATH && landing === HOME_PATH
    ? safeNext(req.nextUrl.searchParams.get("next"), req.nextUrl.origin)
    : null;
  const destination = next ?? landing;
  const response = destination === pathname
    ? NextResponse.next()
    : NextResponse.redirect(new URL(destination, req.url));
  if (rotated) writeSessionCookie(response.cookies, active);
  return response;
}

/** Canonical dashboard landing path for all signed-in users. */
async function landingPath(): Promise<string> {
  return DASHBOARD_PATH;
}

/** A sign-in deep link must stay on this site and cannot return to an auth or admin entry page. */
function safeNext(next: string | null, origin: string): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  try {
    const url = new URL(next, origin);
    if (url.origin !== origin ||
        /^\/(?:admin|signin|register|dashboard|students\/dashboard)(?:\/|$)/.test(url.pathname)) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
