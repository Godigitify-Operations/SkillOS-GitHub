import { NextRequest, NextResponse } from "next/server";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import { apiLogin } from "@/api/server";
import { ApiError } from "@/services/errors";
import { sessionFromLogin, toAccessTokenResponse, writeSessionCookie } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  userName: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

/**
 * Exchanges credentials for a session cookie.
 *
 * The browser posts here rather than to the .NET API directly, and it is not an optimizable hop:
 * only a server response can write an httpOnly cookie, and the REFRESH token — the durable half,
 * good for seven days — must land in one. It never touches client JavaScript.
 *
 * The response does carry the access token, which is a change from when `/api/proxy` attached it on
 * every request. The browser is about to fetch exactly this from `/api/auth/token` in order to talk
 * to the API directly, and answering it here means a fresh session's first call costs no round trip
 * at all. Read lib/auth/access-token.ts before widening what is returned.
 *
 * The proxy decides where to land after the response sets the session cookie.
 */
export async function POST(req: NextRequest) {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ message: "Invalid request body." }, { status: StatusCodes.BAD_REQUEST });
  }

  const parsed = loginSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ message: "Username and password are required." }, { status: StatusCodes.BAD_REQUEST });
  }

  try {
    const login = await apiLogin(parsed.data.userName, parsed.data.password);
    const session = sessionFromLogin(login);

    const res = NextResponse.json(
      {
        userId: session.userId,
        accessToken: toAccessTokenResponse(session),
      },
      // The body holds a bearer token; nothing between here and the tab may keep a copy.
      { headers: { "Cache-Control": "no-store" } },
    );
    writeSessionCookie(res.cookies, session);

    // Clear unowned legacy drafts or drafts belonging to a different account
    const draftCookie = req.cookies.get("skillos_onboarding_profile")?.value;
    if (draftCookie) {
      try {
        const raw = JSON.parse(decodeURIComponent(draftCookie));
        if (!raw || typeof raw !== "object" || !("userId" in raw) || raw.userId !== session.userId) {
          res.cookies.set("skillos_onboarding_profile", "", { maxAge: 0, path: "/" });
        }
      } catch {
        res.cookies.set("skillos_onboarding_profile", "", { maxAge: 0, path: "/" });
      }
    }

    return res;
  } catch (error) {
    if (error instanceof ApiError) {
      // The API returns the same error for "no such user" and "wrong password" (USER_009), on
      // purpose, so an attacker can't enumerate accounts. Pass it through unchanged — do not try
      // to be more helpful here, that would undo the protection.
      return NextResponse.json(
        { message: error.message, code: error.code },
        { status: error.status },
      );
    }
    throw error;
  }
}
