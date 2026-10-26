import { publicEnv } from "@/env.public";
import { getAccessToken, renewAccessToken } from "@/lib/auth/access-token";
import { HOME_PATH, SIGN_IN_PATH } from "@/lib/routes";
import { ApiError } from "@/services/errors";
import { createHttp } from "../core/http";
import type { Transport } from "../core/transport";

/**
 * Targets `{NEXT_PUBLIC_API_BASE_URL}/api` — the browser, calling the .NET API with no hop in
 * between. **Two transports live here**, differing only in the credential:
 *
 *   directHttp        sends `Authorization: Bearer …`, rotates it on a 401, ends the session on a
 *                     second one. Everything a signed-in screen does.
 *   publicDirectHttp  sends no credential at all. For the anonymous endpoints — today the two
 *                     verification calls. No 401 recovery, because there is no session to recover:
 *                     a 401 here is the API's answer, not a stale token.
 *
 * This is the default destination for anything the browser calls. A Route Handler on this app is the
 * exception and needs a reason — see `app-routes.ts`.
 *
 * ## What this replaced, and why
 *
 * Every authenticated call used to go to `/api/proxy/*` on this Next.js app, which attached the
 * bearer from the httpOnly cookie and forwarded it. Correct, and the token never touched client
 * JavaScript — but it put a second server on the critical path of every request, and on the shared
 * B1 plan that server is the same worker rendering the page. A dashboard firing six queries paid
 * six of those. The proxy is gone; the token now comes from `/api/auth/token` once per token
 * lifetime, and the requests themselves go straight out.
 *
 * ## Cross-origin on purpose
 *
 * The site and the API are two hostnames, so every request here is subject to CORS and the site's
 * origin must be in the API's `Cors:AllowedOrigins`. It is not a fallback that degrades: get it
 * wrong and every signed-in screen fails, with the reason only in the browser console.
 *
 * `credentials: "omit"` — the session cookie is `sameSite: lax` and would not ride a cross-site
 * fetch anyway, and the API authenticates from the `Authorization` header alone. Sending nothing is
 * the honest version of that, and it keeps the preflight from needing credential support.
 *
 * ## Auth
 *
 * `headers()` mints the token (memory-cached, see lib/auth/access-token.ts), so callers are still a
 * plain fetch with no auth logic. A 401 is recovered ONCE by forcing a rotation — the reactive half
 * of what the proxy used to do server-side — and a second 401 ends the session.
 */

/** Loop-guarded: already on /auth or /signin, the error just propagates instead. */
function redirectToSignIn(): void {
  if (typeof window === "undefined") return;
  const { pathname, search } = window.location;
  if (pathname === "/auth" || pathname === "/signin") return;
  const next = `${pathname}${search}`;
  // `?next=/dashboard` is exactly where sign-in goes anyway — leave it off rather than putting the
  // default in the URL.
  const isHome = pathname === "/" || pathname === HOME_PATH;
  const target = new URL(SIGN_IN_PATH, window.location.origin);
  if (!isHome) {
    target.searchParams.set("next", next);
  }
  window.location.assign(target.pathname + target.search);
}

/**
 * Everything the two share. Split out so a change to the origin, the cache rule or the network
 * error cannot apply to the authenticated calls and miss the anonymous ones.
 */
const directBase = {
  baseUrl: `${publicEnv.apiBaseUrl}/api`,
  credentials: "omit",
  // Per-user authenticated data; a cached response is one user's rows shown to another.
  cache: "no-store",
  // status 0 is the browser's "never reached a server" marker — see ApiError.isNetwork. Now this
  // covers the API being unreachable as well as the network being down, which the proxy used to
  // distinguish; the user's action is the same either way.
  networkError: {
    status: 0,
    code: "NETWORK_ERROR",
    message: "Could not reach the server. Check your connection and try again.",
  },
} satisfies Omit<Transport, "headers">;

const directTransport: Transport = {
  ...directBase,

  headers: async (hasBody, isFormData): Promise<Record<string, string>> => {
    let token: string;
    try {
      token = await getAccessToken();
    } catch (error) {
      // The session is over and `/api/auth/token` has already cleared the cookie. Leave now rather
      // than firing a request that can only 401 — this is the one auth failure that happens before
      // a request exists for `onUnauthorized` to fire on.
      if (error instanceof ApiError && error.isUnauthorized) redirectToSignIn();
      throw error;
    }

    const headers: Record<string, string> = {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    };
    if (hasBody && !isFormData) headers["Content-Type"] = "application/json";
    return headers;
  },

  recoverFromUnauthorized: renewAccessToken,
  onUnauthorized: redirectToSignIn,
};

/**
 * No credential, and deliberately no `onUnauthorized`: these endpoints are anonymous, so a 401 from
 * one is a refusal of *this* request — a spent verification token, say — and must reach the caller
 * as an error it can show. Redirecting would take a half-finished registration to /signin, which is
 * the one screen the user has already decided against.
 */
const publicDirectTransport: Transport = {
  ...directBase,

  headers: (hasBody, isFormData): Record<string, string> => {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (hasBody && !isFormData) headers["Content-Type"] = "application/json";
    return headers;
  },
};

/** Both wired up in `api/client.ts`. */
export const directHttp = createHttp(directTransport);
export const publicDirectHttp = createHttp(publicDirectTransport);
