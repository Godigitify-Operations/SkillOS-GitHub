import "server-only";

import { cookies } from "next/headers";
import type { ResponseCookies } from "next/dist/server/web/spec-extension/cookies";
import { env } from "@/env";
import type { AccessTokenResponse, LoginResponse } from "@/services/types/auth-types";

/**
 * The session lives in a single httpOnly cookie. Because it is httpOnly, no JavaScript in the
 * browser can read it — an XSS bug cannot exfiltrate the durable refresh token. Only this Next.js
 * server reads and manages the session cookie and rotates refresh tokens.
 *
 * The cookie holds the access token AND the refresh token, because the API rotates the refresh
 * token on every use (RefreshTokenCommandHandler) and both must be replaced atomically. Short-lived
 * in-memory access tokens are provided to the browser for direct calls to the .NET API.
 */

export interface Session {
  userId: string;
  token: string;
  refreshToken: string;
  /** Epoch millis. The API validates expiry with ClockSkew.Zero, so treat this as exact. */
  tokenExpiresAt: number;
  refreshTokenExpiresAt: number;
}

export function sessionFromLogin(login: LoginResponse): Session {
  return {
    userId: login.userId,
    token: login.token,
    refreshToken: login.refreshToken,
    tokenExpiresAt: Date.parse(login.tokenExpiresAt),
    refreshTokenExpiresAt: Date.parse(login.refreshTokenExpiresAt),
  };
}

/**
 * The half of a session the browser is allowed to hold: the access token and when it dies.
 *
 * The one place a token crosses from this server into client JavaScript, so it is written once and
 * every route that does it goes through here. It reads the ACCESS token only — a `Session` also
 * carries the refresh token, and picking fields by hand at each call site is how that one
 * eventually gets picked too.
 */
export function toAccessTokenResponse(session: Session): AccessTokenResponse {
  return { token: session.token, expiresAt: new Date(session.tokenExpiresAt).toISOString() };
}

function isSession(v: unknown): v is Session {
  if (typeof v !== "object" || v === null) return false;
  const s = v as Record<string, unknown>;
  return (
    typeof s.userId === "string" &&
    typeof s.token === "string" &&
    typeof s.refreshToken === "string" &&
    typeof s.tokenExpiresAt === "number" &&
    Number.isFinite(s.tokenExpiresAt) &&
    typeof s.refreshTokenExpiresAt === "number" &&
    Number.isFinite(s.refreshTokenExpiresAt)
  );
}

export function serializeSession(session: Session): string {
  return Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
}

export function deserializeSession(raw: string): Session | null {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * The cookie is NOT encrypted, only base64url-encoded — encoding is not encryption. That is
 * deliberate and safe here: the cookie's contents are tokens the API itself issued and validates
 * by signature, so a user reading their own cookie learns nothing they couldn't get by decoding
 * their own JWT. What matters is that httpOnly stops other people's JavaScript from reading it,
 * and that we never trust the cookie's claims — the API re-validates every request.
 *
 * Never put anything in here you wouldn't hand to the user.
 */
export const sessionCookieOptions = {
  httpOnly: true,
  // Lax lets the cookie ride top-level navigations (so a bookmarked /users works after login)
  // while still blocking it on cross-site POSTs, which is the CSRF case that matters.
  sameSite: "lax",
  secure: env.isProduction,
  path: "/",
} as const;

export async function readSession(): Promise<Session | null> {
  const store = await cookies();
  const raw = store.get(env.sessionCookieName)?.value;
  return raw ? deserializeSession(raw) : null;
}

export function writeSessionCookie(target: ResponseCookies, session: Session): void {
  target.set(env.sessionCookieName, serializeSession(session), {
    ...sessionCookieOptions,
    // The cookie should outlive the access token but die with the refresh token — once the refresh
    // token is expired the session is unrecoverable and the cookie is just dead weight.
    expires: new Date(session.refreshTokenExpiresAt),
  });
}

export function clearSessionCookie(target: ResponseCookies): void {
  target.set(env.sessionCookieName, "", {
    ...sessionCookieOptions,
    maxAge: 0,
    expires: new Date(0),
  });
  target.delete(env.sessionCookieName);
}

/**
 * Treat the access token as expired slightly early so we refresh proactively rather than eating a
 * 401. The API uses ClockSkew.Zero, so a token that expires "now" is already dead by the time the
 * request lands.
 */
const EXPIRY_SKEW_MS = 30_000;

export function isAccessTokenExpired(session: Session, now = Date.now()): boolean {
  return session.tokenExpiresAt - EXPIRY_SKEW_MS <= now;
}

export function isRefreshTokenExpired(session: Session, now = Date.now()): boolean {
  return session.refreshTokenExpiresAt <= now;
}
