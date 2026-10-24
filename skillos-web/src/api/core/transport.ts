import type { QueryParams } from "@/services/utils/list-query-params";

/**
 * What differs between the three places this app makes HTTP calls from. Everything else lives in
 * `core/http.ts`. Named for what they target:
 *
 *   direct.ts     → `{NEXT_PUBLIC_API_BASE_URL}/api`  browser, straight to the .NET API
 *                                                     (`directHttp` with a bearer,
 *                                                      `publicDirectHttp` without one)
 *   app-routes.ts → `/api`                            browser, creating or destroying the session
 *   upstream.ts   → `{API_BASE_URL}/api`              Next.js server, straight to the .NET API
 *
 * ## Which one a new call uses
 *
 * **`direct.ts`, unless the call cannot work from the browser.** The hop through a Route Handler is
 * not free — the API and this app are two App Services on one shared B1 plan, so it competes for the
 * worker rendering the page — and it is not neutral either: a forwarder is a second place for the
 * request shape, the validation and the error mapping to drift.
 *
 * There are only two reasons to reach for `app-routes.ts`, and both are about the httpOnly session
 * cookie, which JavaScript can neither read nor write:
 *
 *   1. the response carries a refresh token that has to become that cookie (signin, register, the
 *      Google callback), or the call exists to spend or clear it (token, logout);
 *   2. the call needs something the browser must not hold — a secret, or state it could be tricked
 *      into replaying, like the Google `state` value.
 *
 * "It belongs to the same screen as one that does" is **not** a reason; that is what kept the two
 * verification calls behind a forwarder longer than it should have.
 *
 * Keep this file dependency-free — it must import into a Client and a Server Component alike.
 */

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** `"users/{id}/status"`. Passing a path without the placeholder to `put` is a COMPILE error. */
export type PathWithId = `${string}{id}${string}`;

export interface RequestOptions {
  /** Pass the object, not a string — the pipeline serializes it. */
  body?: unknown;
  params?: QueryParams;
  /** TanStack Query's `signal`, so a superseded query cancels its in-flight request. */
  signal?: AbortSignal;
}

export interface Transport {
  /** No trailing slash: the pipeline joins with `/`. */
  readonly baseUrl: string;

  /**
   * Async because `upstream.ts` awaits the session cookie and `direct.ts` awaits an access token.
   * `hasBody` gates `Content-Type`.
   *
   * Called again before a retry, so a transport that mints credentials here picks up whatever
   * `recoverFromUnauthorized` produced without having to hand it back.
   */
  headers(hasBody: boolean, isFormData?: boolean): HeadersInit | Promise<HeadersInit>;

  readonly credentials?: RequestCredentials;

  /** `"no-store"` on the server — per-user authenticated data must never be cached. */
  readonly cache?: RequestCache;

  /**
   * Thrown when `fetch` itself rejects: offline, DNS, or the API is down.
   *
   * The status must differ by side. Browser: `0`, which `ApiError.isNetwork` keys on. Server: a real
   * code (503), because a Route Handler re-emits `error.status` and `NextResponse.json({status: 0})`
   * throws a RangeError.
   */
  readonly networkError: { status: number; code: string; message: string };

  /**
   * A chance to fix a 401 before it becomes an error. Return `true` and the pipeline re-reads
   * `headers()` and sends the request exactly ONCE more.
   *
   * Only `direct.ts` implements it, to force a token rotation — the reactive half of what the
   * proxy route handler used to do on the server. Once, because a second 401 on a fresh token means
   * the problem is not staleness.
   */
  recoverFromUnauthorized?(): Promise<boolean>;

  /**
   * The 401 that survived `recoverFromUnauthorized`. direct.ts redirects to /signin: the session
   * could not be renewed, so it is over. The other two do nothing — a 401 from /api/auth/signin
   * means "wrong password".
   */
  onUnauthorized?(): void;
}
