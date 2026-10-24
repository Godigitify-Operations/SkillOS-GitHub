import { StatusCodes } from "http-status-codes";
import { API_PATH } from "@/services/apipath";
import { ApiError } from "@/services/errors";

/**
 * The browser's access token: fetched from `/api/auth/token`, held in MEMORY, and attached to every
 * direct call to the .NET API by `api/transports/direct.ts`.
 *
 * ## Memory, and nothing else
 *
 * Never `localStorage`, never `sessionStorage`, never a readable cookie. A module-level variable
 * dies with the tab, is not shared between tabs, and cannot be read back after a reload — so a token
 * that leaks is bounded by the tab that leaked it and by its own ≤60-minute expiry, and the durable
 * credential (the refresh token) stays in the httpOnly cookie where no script can reach it.
 *
 * This IS a step down from the proxy it replaced, where no token existed in the browser at all. It
 * is the price of removing the hop, and it is the standard shape for it. Nothing here should make
 * the token easier to persist; see docs/04-auth.md.
 *
 * ## Why mints are serialized rather than merely de-duplicated
 *
 * The API rotates the refresh token on every use, so two rotations in flight at once leave one of
 * them holding a token the API has already retired — `USER_011`, and a user signed out at random.
 * The Next.js route has its own single-flight (lib/auth/refresh.ts), but that only covers requests
 * that reach the same process at the same moment. A queue here is what makes a dashboard firing six
 * queries into an expired token produce ONE mint.
 */

const TOKEN_URL = `/api/${API_PATH.APP.TOKEN}`;

interface AccessToken {
  token: string;
  /** Epoch millis. */
  expiresAt: number;
}

/**
 * Treat the token as spent slightly early. The API validates with `ClockSkew.Zero`, so one that
 * expires "now" is already dead by the time the request lands — and unlike the proxy, there is a
 * public network between us and it. Matches EXPIRY_SKEW_MS in lib/auth/session.ts.
 */
const EXPIRY_SKEW_MS = 30_000;

let cached: AccessToken | null = null;

/**
 * The tail of the mint queue. Never rejects — a failed mint must not poison every later one — so
 * callers read the outcome from their own link, not from this.
 */
let queue: Promise<void> = Promise.resolve();

function isUsable(token: AccessToken | null): token is AccessToken {
  return token !== null && token.expiresAt - EXPIRY_SKEW_MS > Date.now();
}

function enqueue<T>(work: () => Promise<T>): Promise<T> {
  const result = queue.then(work);
  queue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

async function mint(force: boolean): Promise<AccessToken> {
  let response: Response;
  try {
    response = await fetch(TOKEN_URL, {
      // POST is the force-a-rotation verb — see the route handler.
      method: force ? "POST" : "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
  } catch {
    cached = null;
    throw new ApiError({
      status: 0,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Check your connection and try again.",
    });
  }

  if (!response.ok) {
    cached = null;
    // The route answers `{ message }` and has already cleared the session cookie. A 401 here is
    // terminal: the refresh token is gone, so there is nothing left to try.
    const message =
      response.status === StatusCodes.UNAUTHORIZED
        ? "Your session has expired. Please sign in again."
        : "Could not renew your session. Please sign in again.";
    throw new ApiError({ status: response.status, message });
  }

  const body = (await response.json()) as { token?: string; expiresAt?: string };
  const expiresAt = Date.parse(body.expiresAt ?? "");
  if (!body.token || !Number.isFinite(expiresAt)) {
    cached = null;
    throw new ApiError({ status: StatusCodes.BAD_GATEWAY, message: "Could not renew your session. Please sign in again." });
  }

  cached = { token: body.token, expiresAt };
  return cached;
}

/**
 * The token to put in an `Authorization` header. Fetches one if there isn't a usable one in hand.
 *
 * Throws `ApiError` with status 401 when the session is over — the direct transport turns that into
 * the redirect to /signin.
 */
export async function getAccessToken(): Promise<string> {
  if (isUsable(cached)) return cached.token;
  return enqueue(async () => {
    // Somebody ahead of us in the queue already minted one; asking again would spend a rotation for
    // nothing.
    if (isUsable(cached)) return cached.token;
    return (await mint(false)).token;
  });
}

/**
 * Called after the API answers 401 on a token we believed was good — a signing key rotated, or a
 * clock further out than the skew allows. Forces a rotation and reports whether the retry is worth
 * making.
 *
 * Never throws: a failure here means "give up", and the caller's 401 handling takes it from there.
 */
export async function renewAccessToken(): Promise<boolean> {
  const rejected = cached?.token;

  return enqueue(async () => {
    // Someone ahead of us in the queue already replaced the token our request was rejected for.
    // Theirs is as new as anything we could ask for, and spending another rotation to prove it
    // would be the race this queue exists to prevent.
    if (isUsable(cached) && cached.token !== rejected) return true;
    try {
      await mint(true);
      return true;
    } catch {
      return false;
    }
  });
}

/**
 * Seeds the token the server just issued, so the first API call of a fresh session skips the round
 * trip to `/api/auth/token`. Sign-in is the one moment we have a token in hand for free.
 */
export function primeAccessToken(token: string, expiresAt: string): void {
  const parsed = Date.parse(expiresAt);
  if (!token || !Number.isFinite(parsed)) return;
  cached = { token, expiresAt: parsed };
}

/** Drops the in-memory token. For sign-out, ahead of the reload that would discard it anyway. */
export function clearAccessToken(): void {
  cached = null;
}
