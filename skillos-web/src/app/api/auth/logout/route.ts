import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * Drops the session cookie.
 *
 * The API exposes no revoke endpoint, so the issued JWT stays technically valid until it expires
 * (up to 60 minutes). Clearing the cookie means this browser can no longer present it, which is
 * what logout means to the user. If real revocation ever matters — a "sign out everywhere" button,
 * say — the API needs an endpoint that clears the user's stored refresh token.
 */
export async function POST() {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res.cookies);
  return res;
}
