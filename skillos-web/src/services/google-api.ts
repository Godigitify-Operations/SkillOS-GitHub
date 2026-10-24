import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";
import type { LoginResponse } from "./types/auth-types";

/**
 * "Continue with Google" — `SkillOS.Api/Features/GoogleAuth/`.
 *
 * PURE, like `auth-api.ts`: it takes an `Http` rather than importing one. Only the server wires it
 * up (`anonymousApi.google`), because the callback answers with a token pair whose refresh half only
 * a server response can put in an httpOnly cookie. The browser reaches them through
 * `app/api/auth/google/route.ts`.
 *
 * The types live here rather than in `types/` because — unlike the auth and registration DTOs —
 * nothing server-only needs them: the route handler, `<SocialSignIn>` and `<RegisterForm>` all
 * import from this file, and it pulls in no transport of its own.
 */

/**
 * Which screen the button was on — `GoogleAuthMode.cs`. It decides one thing: what happens when the
 * Google address already has an account. From sign-in that is success; from register it is the same
 * "already exists" conflict the six-digit flow answers with.
 *
 * Sent when the URL is minted and then sealed into the signed `state`, so the callback reads it from
 * there rather than from a caller who could have changed their mind in between.
 */
export const GoogleAuthMode = {
  SignIn: 1,
  Register: 2,
} as const;
export type GoogleAuthMode = (typeof GoogleAuthMode)[keyof typeof GoogleAuthMode];

/** Which of the two payloads on `GoogleAuthResultResponse` is set. */
export const GoogleAuthOutcome = {
  SignedIn: 1,
  RegistrationRequired: 2,
} as const;
export type GoogleAuthOutcome = (typeof GoogleAuthOutcome)[keyof typeof GoogleAuthOutcome];

export interface GoogleAuthUrlResponse {
  /** Fully formed by the API — client id, scopes, redirect URI and state already in it. Never edited here. */
  authorizationUrl: string;
  /**
   * The same `state` embedded in that URL. The API signs it, which proves the API minted it; it
   * cannot prove it came back in the browser that started the flow, because the API never sees a
   * browser. That half is ours — the route handler keeps this in an httpOnly cookie and refuses a
   * callback that does not present the same one.
   */
  state: string;
}

/**
 * Where the callback leaves a draft when it could not hand it to an opener — the full-page path,
 * where the navigation to /register would otherwise discard it.
 *
 * Declared here so the route handler that writes it and the form that reads it cannot drift apart.
 */
export const GOOGLE_DRAFT_STORAGE_KEY = "skillos.google.draft";

/**
 * How the popup hands its outcome back.
 *
 * A `BroadcastChannel` rather than `window.opener.postMessage` alone, because the opener link does
 * not survive the trip. `accounts.google.com` sends `Cross-Origin-Opener-Policy: same-origin`, which
 * puts the popup in a different browsing context group — the browser blocks `popup.closed` from the
 * opener (a console warning every time it is read) and can leave `window.opener` null on the way
 * back, even though the callback is same-origin with the page that started the flow.
 *
 * A channel is same-origin messaging that never involved the opener relationship, so COOP has
 * nothing to sever. `postMessage` is still attempted alongside it, for the case where the link did
 * survive; whichever arrives first wins and the second is ignored.
 */
export const GOOGLE_RESULT_CHANNEL = "skillos-google";

/** A verified address, a name to prefill, and the token that lets registration skip the code. */
export interface GoogleRegistrationDraft {
  /** Normalized — lowercased and trimmed, exactly as the register call will compare it. */
  email: string;
  /** Google's `name` claim, or empty. A suggestion for the form, not a value the API insists on. */
  fullName: string;
  /**
   * The same single-use proof-of-address token `POST /api/auth/verification/verify` hands out. It is
   * a real `verification_codes` row, so registration needed no new branch to accept it.
   */
  emailVerificationToken: string;
  /** When that token stops counting — ISO-8601 UTC. */
  expiresAt: string;
}

/** Exactly one of `session` / `registration` is set, and `outcome` says which. */
export interface GoogleAuthResultResponse {
  outcome: GoogleAuthOutcome;
  /** `SignedIn` — the same LoginResponse a password sign-in returns. */
  session?: LoginResponse;
  /** `RegistrationRequired` — no account holds this address, and nothing has been created. */
  registration?: GoogleRegistrationDraft;
}

export function createGoogleApi(http: Http) {
  return {
    /**
     * Mints one attempt. A POST even though it reads nothing: the `state` it returns is a credential
     * the callback will check, and a cacheable GET is how a browser hands two people the same one.
     *
     * Answers `EXT_001` when `Authentication:Google` is not configured — a fresh checkout's normal
     * state, and the honest answer for it.
     */
    url: (body: { mode: GoogleAuthMode }) =>
      http.post<GoogleAuthUrlResponse, { mode: GoogleAuthMode }>(API_PATH.GOOGLE.URL, body),

    /**
     * Spends the single-use authorization code. `EXT_002` bad state, `EXT_003` exchange failed,
     * `EXT_004` Google has not verified the address, `USER_002` the address already has an account
     * (register mode only), `USER_010` the account is inactive.
     *
     * There is no `mode` field, deliberately — the branch is read out of the signed `state`.
     */
    complete: (body: { code: string; state: string }) =>
      http.post<GoogleAuthResultResponse, { code: string; state: string }>(API_PATH.GOOGLE.CALLBACK, body),
  };
}

export type GoogleApi = ReturnType<typeof createGoogleApi>;
