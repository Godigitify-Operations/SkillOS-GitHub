import { NextResponse, type NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import { anonymousApi } from "@/api/server";
import { jsonRoute } from "@/lib/api-route";
import { ApiError } from "@/services/errors";
import { sessionFromLogin, toAccessTokenResponse, writeSessionCookie } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * Creates the account and starts the session.
 *
 * `POST /api/auth/register` on the .NET API answers a full `LoginResponse` — the person who just
 * filled in the form is signed in, rather than being handed to /signin to type the password they
 * chose ten seconds ago. That is the reason this hop is not optional even though the endpoint is
 * anonymous: only a server response can write an httpOnly cookie, so the REFRESH token has to land
 * here, and it never reaches client JavaScript.
 *
 * The access token comes back in the body, as it does from /api/auth/signin — a new account goes
 * straight to the dashboard, whose first calls can then go direct without a detour via
 * /api/auth/token first.
 *
 * ## The schema below is a guard, not the validation
 *
 * The form validates for the user and the API validates for real (RegisterLearnerValidator, which
 * mirrors the form's password rules deliberately). This one only stops a malformed body from
 * becoming a confusing 400 from two hops away — so it checks shapes and lengths, and leaves
 * "is this a strong password" to the two places that answer it properly.
 */
const schema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  fullName: z.string().trim().min(1).max(200),
  email: z.string().trim().min(1).max(256),
  phone: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^\+?[1-9][\d\s\-().]{6,19}$/, "Invalid international phone format")
    .refine(
      (val) => {
        const digits = val.replace(/[\s\-().]/g, "");
        return /^\+?[1-9]\d{6,14}$/.test(digits);
      },
      { message: "Phone number must contain between 7 and 15 digits (E.164 standard)" },
    ),
  // No `location` — the API's command has no such field, and a body carrying one would be a
  // silently ignored field rather than a stored one. It belongs to the profile, after signup.
  password: z.string().min(1).max(128),
  agreeTerms: z.boolean().refine((val) => val === true, "Terms must be accepted"),
  emailVerificationToken: z.uuid(),
  phoneVerificationToken: z.uuid().optional(),
  signUpProvider: z.enum(["password", "google", "github"]).optional(),
});

export async function POST(req: NextRequest) {
  return jsonRoute(req, schema, "Registration details are incomplete.", async (body) => {
    const response = await anonymousApi.registration.register(body);

    if (!response.data) {
      throw new ApiError({
        status: StatusCodes.INTERNAL_SERVER_ERROR,
        message: "Registration returned no session.",
      });
    }

    const session = sessionFromLogin(response.data);
    const res = NextResponse.json(
      { userId: session.userId, accessToken: toAccessTokenResponse(session) },
      // The body holds a bearer token; nothing between here and the tab may keep a copy.
      { status: StatusCodes.CREATED, headers: { "Cache-Control": "no-store" } },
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
  });
}
