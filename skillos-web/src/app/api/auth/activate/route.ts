import { NextResponse, type NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import { anonymousApi } from "@/api/server";
import { ApiError } from "@/services/errors";
import { sessionFromLogin, toAccessTokenResponse, writeSessionCookie } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const schema = z.object({
  token: z.string().min(1, "Invitation token is required"),
  password: z.string().min(8, "Password must be at least 8 characters long"),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
});

export async function POST(req: NextRequest) {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ message: "Invalid request body." }, { status: StatusCodes.BAD_REQUEST });
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ message: "Token and valid password are required." }, { status: StatusCodes.BAD_REQUEST });
  }

  try {
    const response = await anonymousApi.invitation.activate(parsed.data);
    const login = response.data as unknown as import("@/services/types/auth-types").LoginResponse;
    if (!login) {
      throw new ApiError({
        status: StatusCodes.INTERNAL_SERVER_ERROR,
        message: "Activation returned no session.",
      });
    }

    const session = sessionFromLogin(login);
    const res = NextResponse.json(
      {
        userId: session.userId,
        accessToken: toAccessTokenResponse(session),
      },
      { headers: { "Cache-Control": "no-store" } },
    );

    // Overwrite any existing session cookie with the new student's session!
    writeSessionCookie(res.cookies, session);
    return res;
  } catch (err) {
    if (err instanceof ApiError) {
      return NextResponse.json({ message: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { message: err instanceof Error ? err.message : "Failed to activate account." },
      { status: StatusCodes.INTERNAL_SERVER_ERROR },
    );
  }
}
