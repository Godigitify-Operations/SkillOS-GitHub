import { NextResponse, type NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import { serverApi } from "@/api/server";
import { jsonRoute } from "@/lib/api-route";
import { ApiError } from "@/services/errors";
import { sessionFromLogin, toAccessTokenResponse, writeSessionCookie } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const schema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
  signOutOtherDevices: z.boolean().default(true),
});

/**
 * Updates the signed-in user's password and rotates the session cookie.
 *
 * When `signOutOtherDevices` is true, the .NET API revokes all prior access tokens and rotates
 * the refresh token, returning a fresh `LoginResponse`. Routing through this handler lets us
 * rewrite the httpOnly session cookie and return the new access token so the caller stays signed
 * in on this device.
 */
export async function POST(req: NextRequest) {
  return jsonRoute(req, schema, "Password change details are invalid.", async (body) => {
    const api = await serverApi();
    const response = await api.auth.changePassword(body);

    if (!response.data) {
      throw new ApiError({
        status: StatusCodes.INTERNAL_SERVER_ERROR,
        message: "Password change returned no session.",
      });
    }

    const session = sessionFromLogin(response.data);
    const res = NextResponse.json(
      { userId: session.userId, accessToken: toAccessTokenResponse(session) },
      { headers: { "Cache-Control": "no-store" } },
    );
    writeSessionCookie(res.cookies, session);
    return res;
  });
}
