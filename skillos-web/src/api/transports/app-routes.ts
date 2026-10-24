import { createHttp } from "../core/http";
import type { Transport } from "../core/transport";

/**
 * Targets `/api` — this app's own Route Handlers, not the .NET API. **The exception, not the
 * default**: every call here pays a hop through this app's own worker, so it is for the calls that
 * cannot go direct, and `core/transport.ts` states the test they have to pass. Today:
 *
 *   signin   — no access token yet, so `direct.ts` would stop to fetch one and 401. And only a
 *              server response can write the httpOnly cookie the refresh token has to live in.
 *   register — same: it answers with a token pair, and the refresh half must not reach the browser.
 *   logout   — JavaScript cannot delete an httpOnly cookie.
 *   google   — the POST leg stores the OAuth `state` in a cookie the browser cannot read, which is
 *              the point of it; the GET leg is Google's redirect target.
 *
 * The registration flow's send and verify calls used to be here and are not any more — they proved
 * only that they *could* be forwarded, never that they had to be. See `app-registration-api.ts`.
 *
 * **No `onUnauthorized`**, deliberately: a 401 from /api/auth/signin means "wrong password", not
 * "session died", so redirecting would be wrong and on /signin it would loop.
 *
 * These routes answer a bare body (`{ userId }`), not the API envelope. `toEnvelope` in core/http.ts
 * normalizes it, which is what lets them share the pipeline.
 */

const routesTransport: Transport = {
  baseUrl: "/api",
  headers: (hasBody, isFormData): Record<string, string> =>
    hasBody && !isFormData ? { "Content-Type": "application/json" } : {},
  credentials: "same-origin",
  networkError: {
    status: 0,
    code: "NETWORK_ERROR",
    // If THIS fails the Next.js app itself is down, not just the API behind it.
    message: "Could not reach the server. Check that the app and API are running.",
  },
};

/** Used only by `services/app-*-api.ts` and the Google sign-in button. */
export const routesHttp = createHttp(routesTransport);
