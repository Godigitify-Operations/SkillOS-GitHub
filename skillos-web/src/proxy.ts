import { NextRequest, NextResponse } from "next/server";
import { routeSignedInLanding } from "@/lib/auth/landing-proxy";
import { deserializeSession, isRefreshTokenExpired } from "@/lib/auth/session";
import { HOME_PATH } from "@/lib/routes";

/**
 * Route guard. `proxy.ts`, not `middleware.ts` — Next.js 16 renamed the convention. Its runtime is
 * always Node.js, which is why the Buffer calls in lib/auth/session.ts are safe here.
 *
 * **A UX guard, not a security boundary.** It checks the cookie before routing and asks the API for
 * effective permissions on dashboard entry. The API still enforces authorization on every request.
 */

/**
 * Reachable without a session. Signed-in visitors go through /dashboard, where the landing decision
 * uses current permissions.
 *
 * The Google callback is deliberately NOT here — it lives at `/api/auth/google`, and the matcher
 * below excludes `/api` wholesale. That is the reason it was put there: whoever lands on a federated
 * callback has no session by definition, and a redirect to /signin would discard the authorization
 * code on the query string.
 */
const PUBLIC_PATHS = [
  "/auth",
  "/signin",
  "/register",
  "/forgot-password",
  "/create-password",
];

/**
 * Reachable by **everyone**, and redirected for nobody — the third category, added when `/` became
 * the marketing home page.
 *
 * `PUBLIC_PATHS` is not the same thing and cannot be reused for this. Those paths are signed-OUT
 * only: the guard bounces a signed-in visitor off them, which is right for a sign-in form and wrong
 * for a landing page. A learner with a live session who clicks the site's own logo, or arrives from
 * an email, has to actually see the page.
 *
 * Matched **exactly**, unlike `PUBLIC_PATHS`. The prefix test there is `pathname.startsWith(p + "/")`,
 * which for `"/"` is every URL in the app — it would turn the guard off site-wide. Marketing pages
 * are therefore listed one by one; add each new one here as it ships.
 */
const MARKETING_PATHS: readonly string[] = ["/home", "/privacy", "/terms"];


export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  const cookieName = process.env.SESSION_COOKIE_NAME?.trim() || "skillos_session";
  const raw = req.cookies.get(cookieName)?.value;
  const session = raw ? deserializeSession(raw) : null;
  const signedIn = session !== null && !isRefreshTokenExpired(session);

  // Directly open auth page when accessing root "/"
  if (pathname === "/") {
    if (signedIn) {
      return NextResponse.redirect(home(req));
    }
    const url = req.nextUrl.clone();
    url.pathname = "/auth";
    return NextResponse.redirect(url);
  }

  // Before either redirect, and deliberately so: a marketing page is exempt from BOTH of them.
  if (MARKETING_PATHS.includes(pathname)) {
    return NextResponse.next();
  }

  // Invitation activation route: reachable by anyone (signed-in or signed-out with invitation token)
  if (pathname === "/activate" || pathname.startsWith("/activate/")) {
    return NextResponse.next();
  }

  // Redirect legacy /forget-password to canonical /forgot-password
  if (pathname === "/forget-password" || pathname.startsWith("/forget-password/")) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.replace(/^\/forget-password/, "/forgot-password");
    return NextResponse.redirect(url, { status: 308 });
  }

  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!signedIn && !isPublic) {
    const url = req.nextUrl.clone();
    url.pathname = "/auth";
    url.search = "?mode=signin";
    // Remember where they were headed so the landing decision can send them back after sign-in.
    url.searchParams.set("next", `${pathname}${search}`);

    const res = NextResponse.redirect(url);
    if (raw) {
      res.cookies.set(cookieName, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 0,
        expires: new Date(0),
      });
      res.cookies.delete(cookieName);
    }
    setNoCacheHeaders(res);
    return res;
  }

  if (signedIn && isPublic) {
    return NextResponse.redirect(home(req));
  }

  if (session && signedIn && pathname === HOME_PATH) {
    const landingRes = await routeSignedInLanding(req, session);
    setNoCacheHeaders(landingRes);
    return landingRes;
  }

  const res = NextResponse.next();
  if (!isPublic || pathname === "/auth") {
    setNoCacheHeaders(res);
  }
  return res;
}

function setNoCacheHeaders(res: NextResponse): void {
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.headers.set("Pragma", "no-cache");
  res.headers.set("Expires", "0");
}

function home(req: NextRequest): URL {
  const url = req.nextUrl.clone();
  url.pathname = HOME_PATH;
  url.search = "";
  return url;
}

export const config = {
  matcher: [
    /*
     * Everything except /api/* (route handlers answer 401 JSON, not an HTML redirect), build output,
     * static files, and the SEO endpoints.
     *
     * The SEO exclusions are load-bearing: robots.txt, sitemap.xml and opengraph-image are served by
     * app/ conventions, so unlisted they'd be treated as protected pages and 307 an anonymous
     * request to /signin — and a crawler is always anonymous.
     */
    "/((?!api|_next/static|_next/image|favicon\\.ico|robots\\.txt|sitemap\\.xml|manifest\\.webmanifest|opengraph-image|twitter-image|apple-icon|icon|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|webmanifest)$).*)",
  ],
};
