import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { apiAs } from "@/api/server";
import { refreshSession } from "@/lib/auth/refresh";
import { isAccessTokenExpired, sessionFromLogin, writeSessionCookie, type Session } from "@/lib/auth/session";
import {
  ADMIN_PATH,
  DASHBOARD_PATH,
  HOME_PATH,
  INSTITUTE_ADMIN_PATH,
  MENTOR_PATH,
  ONBOARDING_PATH,
  toMentorPortalRoute,
} from "@/lib/routes";
import { MenuType, NavSection, PermissionType } from "@/services/types/enums";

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
  const landing = await landingPath(active.token);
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

/** Choose the landing page from effective permissions. */
async function landingPath(token: string): Promise<string> {
  let permissionsData;
  try {
    permissionsData = (await apiAs(token).auth.myPermissions()).data;
  } catch {
    return DASHBOARD_PATH;
  }

  const modules = permissionsData?.modules ?? [];
  const isMentorPortal = Boolean(
    permissionsData?.isSkillOsMentor || permissionsData?.isBatchScopedInstructor,
  );
  const menus = modules.flatMap((module) => module.menus);
  if (menus.some((menu) =>
    menu.menuId === MenuType.AdminDashboard && menu.permissions.includes(PermissionType.View))) {
    return ADMIN_PATH;
  }

  if (menus.some((menu) =>
    menu.menuId === MenuType.InstituteDashboard && menu.permissions.includes(PermissionType.View))) {
    return isMentorPortal ? MENTOR_PATH : INSTITUTE_ADMIN_PATH;
  }

  const consoleRoute = menus.find((menu) =>
    menu.navSection === NavSection.Console && menu.permissions.length > 0 && menu.route)?.route;
  if (consoleRoute) {
    return isMentorPortal ? toMentorPortalRoute(consoleRoute) : consoleRoute;
  }

  // Learners who left signup before finishing should resume onboarding after their next sign-in.
  // Admin and console users return above; non-learners receive 403 here and keep the normal home.
  try {
    const onboarding = (await apiAs(token).onboarding.getProfile()).data;
    if (onboarding && !onboarding.isComplete) return ONBOARDING_PATH;
  } catch {
    // Onboarding status is a UX hint, not an auth boundary. Keep the dashboard reachable if the
    // onboarding endpoint is unavailable or the account is not a learner.
  }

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
