import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth/session";
import { serverApi } from "@/api/server";

export const dynamic = "force-dynamic";

/**
 * Drops the session cookie and revokes the refresh token on the .NET API.
 */
export async function POST() {
  try {
    const api = await serverApi();
    await api.auth.logout();
  } catch {
    // Session may have already expired or upstream API is unreachable;
    // cookie must be cleared regardless so the browser is always signed out cleanly.
  }

  const res = NextResponse.json(
    { ok: true },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    },
  );
  clearSessionCookie(res.cookies);
  res.cookies.set("skillos_onboarding_profile", "", { maxAge: 0, expires: new Date(0), path: "/" });
  res.cookies.delete("skillos_onboarding_profile");
  return res;
}
