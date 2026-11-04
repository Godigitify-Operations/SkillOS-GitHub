import { NextRequest, NextResponse } from "next/server";
import { StatusCodes } from "http-status-codes";
import {
  completeOnboardingSchema,
  completeOnboardingBaseSchema,
  CompleteOnboardingPayload,
} from "@/features/onboarding/schemas/onboarding";
import { ApiError } from "@/services/errors";
import { clearSessionCookie } from "@/lib/auth/session";
import {
  executeWithRouteSession,
  getRouteSession,
  persistRouteSession,
  type RouteSession,
} from "@/lib/auth/route-session";

export const dynamic = "force-dynamic";

const ONBOARDING_COOKIE_NAME = "skillos_onboarding_profile";

function unauthorizedResponse(message = "Authentication required", error = "UNAUTHORIZED") {
  const res = NextResponse.json(
    { success: false, error, message },
    {
      status: StatusCodes.UNAUTHORIZED,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    }
  );
  clearSessionCookie(res.cookies);
  return res;
}

interface BackendLearnerOnboardingResponse {
  stage?: string;
  customStage?: string | null;
  course?: string;
  institution?: string | null;
  targetRole?: string;
  language?: string;
  assessmentStatus?: string;
  completedAt?: string | null;
  isComplete?: boolean;
}

interface OnboardingDraftCookiePayload {
  userId?: string | null;
  profile: Partial<CompleteOnboardingPayload>;
}

function parseOnboardingDraftCookie(cookieValue: string | undefined): OnboardingDraftCookiePayload | null {
  if (!cookieValue) return null;
  try {
    const raw = JSON.parse(decodeURIComponent(cookieValue));
    if (!raw || typeof raw !== "object") return null;

    if ("profile" in raw && typeof raw.profile === "object" && raw.profile !== null) {
      const parsedProfile = completeOnboardingBaseSchema.partial().safeParse(raw.profile);
      if (!parsedProfile.success) return null;
      return {
        userId: typeof raw.userId === "string" ? raw.userId : null,
        profile: parsedProfile.data,
      };
    }

    // Direct profile legacy format
    const parsedLegacy = completeOnboardingBaseSchema.partial().safeParse(raw);
    if (!parsedLegacy.success) return null;
    return {
      userId: null,
      profile: parsedLegacy.data,
    };
  } catch {
    return null;
  }
}

/**
 * GET /api/onboarding/profile
 * Retrieves the currently saved onboarding profile from the PostgreSQL backend
 * for authenticated learners (source of truth), or returns an account-scoped draft fallback.
 */
export async function GET(req: NextRequest) {
  let routeSession: RouteSession | null;
  try {
    routeSession = await getRouteSession();
  } catch (err) {
    console.error("Could not refresh session for onboarding profile:", err);
    return NextResponse.json(
      { success: false, message: "Could not renew your session. Please retry." },
      { status: StatusCodes.SERVICE_UNAVAILABLE, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!routeSession) {
    return unauthorizedResponse();
  }
  const { session } = routeSession;
  const withSession = (response: NextResponse) => persistRouteSession(response, routeSession);

  // 1. Try reading directly from the backend database if user has an active session (source of truth)
  try {
    const res = await executeWithRouteSession(routeSession, (http) =>
      http.get<BackendLearnerOnboardingResponse>("learners/onboarding")
    );
    if (res.data && (res.data.stage || res.data.course)) {
      const profile: CompleteOnboardingPayload = {
        stage: (res.data.stage as CompleteOnboardingPayload["stage"]) || "Undergraduate",
        customStage: res.data.customStage ?? null,
        course: res.data.course || "B.Tech CSE",
        institution: res.data.institution ?? null,
        targetRole: res.data.targetRole || "Software Development Engineer (SDE 1 / SDE 2)",
        language: res.data.language || "English (Professional)",
        assessmentStatus: (res.data.assessmentStatus as CompleteOnboardingPayload["assessmentStatus"]) || "completed",
        completedAt: res.data.completedAt ?? undefined,
      };

      return withSession(NextResponse.json(
        {
          success: true,
          hasProfile: true,
          isComplete: res.data.isComplete ?? !!res.data.completedAt,
          profile,
        },
        {
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
            Pragma: "no-cache",
            Expires: "0",
          },
        }
      ));
    }
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === StatusCodes.FORBIDDEN) {
        return withSession(
          NextResponse.json(
            {
              success: false,
              error: "FORBIDDEN",
              message: "You do not have permission to access learner onboarding.",
            },
            {
              status: StatusCodes.FORBIDDEN,
              headers: {
                "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
                Pragma: "no-cache",
                Expires: "0",
              },
            }
          )
        );
      }
      if (err.status === StatusCodes.UNAUTHORIZED) {
        return unauthorizedResponse("Your session has expired. Please sign in again.");
      }
    }
    console.warn("Could not query backend for onboarding profile; checking account draft:", err);
  }

  // 2. Cookie draft fallback scoped to account
  const rawCookie = req.cookies.get(ONBOARDING_COOKIE_NAME)?.value;
  const draft = parseOnboardingDraftCookie(rawCookie);

  if (!draft || !draft.profile || Object.keys(draft.profile).length === 0) {
    return withSession(NextResponse.json({
      success: true,
      hasProfile: false,
      profile: null,
    }));
  }

  // If user is authenticated, ensure the draft belongs to this account
  if (session) {
    if (draft.userId !== session.userId) {
      // Draft does not belong to this account (unowned legacy draft or belongs to another user).
      // Clear it and do not return it.
      const res = NextResponse.json({
        success: true,
        hasProfile: false,
        profile: null,
      });
      res.cookies.set(ONBOARDING_COOKIE_NAME, "", { maxAge: 0, path: "/" });
      return withSession(res);
    }
  } else {
    // Unauthenticated user: if draft has an explicit owner ID, do not leak it to anonymous visitors
    if (draft.userId) {
      return withSession(NextResponse.json({
        success: true,
        hasProfile: false,
        profile: null,
      }));
    }
  }

  return withSession(NextResponse.json({
    success: true,
    hasProfile: true,
    profile: draft.profile,
  }));
}

/**
 * POST /api/onboarding/profile
 * Validates and saves the onboarding profile or step draft into the PostgreSQL backend
 * and syncs an account-scoped cookie draft.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid JSON request body." },
      { status: StatusCodes.BAD_REQUEST }
    );
  }

  // Validate against full schema, or partial draft
  const fullValidation = completeOnboardingSchema.safeParse(body);
  const partialValidation = completeOnboardingBaseSchema.partial().safeParse(body);

  if (!partialValidation.success) {
    return NextResponse.json(
      {
        success: false,
        message: "Validation failed.",
        errors: partialValidation.error.format(),
      },
      { status: StatusCodes.UNPROCESSABLE_ENTITY }
    );
  }

  // Consistent custom-stage validation: If Stage is "Other", customStage must be nonblank
  if (
    partialValidation.data.stage === "Other" &&
    (!partialValidation.data.customStage || partialValidation.data.customStage.trim().length === 0)
  ) {
    return NextResponse.json(
      {
        success: false,
        message: "Please enter your custom education or career stage.",
        errors: {
          customStage: {
            _errors: ["Please enter your custom education or career stage."],
          },
        },
      },
      { status: StatusCodes.UNPROCESSABLE_ENTITY }
    );
  }

  let routeSession: RouteSession | null;
  try {
    routeSession = await getRouteSession();
  } catch (err) {
    console.error("Could not refresh session for onboarding save:", err);
    return NextResponse.json(
      { success: false, message: "Could not renew your session. Please retry." },
      { status: StatusCodes.SERVICE_UNAVAILABLE, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!routeSession) {
    return unauthorizedResponse();
  }
  const { session } = routeSession;
  const withSession = (response: NextResponse) => persistRouteSession(response, routeSession);

  // 1. Fetch current backend profile to prevent overwriting previously saved fields when resuming
  let backendProfile: BackendLearnerOnboardingResponse | null = null;
  try {
    const backendRes = await executeWithRouteSession(routeSession, (http) =>
      http.get<BackendLearnerOnboardingResponse>("learners/onboarding")
    );
    backendProfile = backendRes.data ?? null;
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === StatusCodes.FORBIDDEN) {
        return withSession(
          NextResponse.json(
            {
              success: false,
              error: "FORBIDDEN",
              message: "You do not have permission to access learner onboarding.",
            },
            {
              status: StatusCodes.FORBIDDEN,
              headers: {
                "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
                Pragma: "no-cache",
                Expires: "0",
              },
            }
          )
        );
      }
      if (err.status === StatusCodes.UNAUTHORIZED) {
        return unauthorizedResponse("Your session has expired. Please sign in again.");
      }
    }
    backendProfile = null;
  }

  // 2. Existing cookie payload merge: only merge if draft belongs to current user
  let currentProfile: Partial<CompleteOnboardingPayload> = {};
  const rawCookie = req.cookies.get(ONBOARDING_COOKIE_NAME)?.value;
  const existingDraft = parseOnboardingDraftCookie(rawCookie);
  if (existingDraft && existingDraft.userId === session.userId) {
    currentProfile = existingDraft.profile;
  }

  const isObj = typeof body === "object" && body !== null;
  const hasInstitutionInBody = isObj && "institution" in (body as Record<string, unknown>);
  const isCompleteRequested = isObj && (body as Record<string, unknown>).isComplete === true;
  const isFinished = isCompleteRequested || fullValidation.success;

  // Resolve institution: body takes precedence, then backend saved value, then draft
  const institutionValue = hasInstitutionInBody
    ? (partialValidation.data.institution ?? null)
    : (backendProfile?.institution !== undefined
        ? backendProfile.institution
        : (currentProfile.institution ?? null));

  // Merge submitted fields with backend saved profile (source of truth), then draft, then sensible fallback
  const updatedProfile: CompleteOnboardingPayload = {
    stage:
      partialValidation.data.stage ||
      (backendProfile?.stage as CompleteOnboardingPayload["stage"]) ||
      currentProfile.stage ||
      "Undergraduate",
    customStage:
      partialValidation.data.customStage !== undefined
        ? partialValidation.data.customStage
        : (backendProfile?.customStage !== undefined
            ? backendProfile.customStage
            : (currentProfile.customStage ?? null)),
    course:
      partialValidation.data.course ||
      backendProfile?.course ||
      currentProfile.course ||
      "B.Tech CSE",
    institution: institutionValue,
    targetRole:
      partialValidation.data.targetRole ||
      backendProfile?.targetRole ||
      currentProfile.targetRole ||
      "Software Development Engineer (SDE 1 / SDE 2)",
    targetRoles:
      partialValidation.data.targetRoles ||
      currentProfile.targetRoles ||
      (partialValidation.data.targetRole ? [partialValidation.data.targetRole] : undefined),
    skills:
      partialValidation.data.skills ||
      currentProfile.skills ||
      [],
    language:
      partialValidation.data.language ||
      backendProfile?.language ||
      currentProfile.language ||
      "English (Professional)",
    assessmentStatus:
      partialValidation.data.assessmentStatus ||
      (backendProfile?.assessmentStatus as CompleteOnboardingPayload["assessmentStatus"]) ||
      currentProfile.assessmentStatus ||
      "completed",
    completedAt: isFinished
      ? (backendProfile?.completedAt || currentProfile.completedAt || new Date().toISOString())
      : (backendProfile?.completedAt || currentProfile.completedAt),
  };

  const draftToStore: OnboardingDraftCookiePayload = {
    userId: session.userId,
    profile: updatedProfile,
  };

  // Build backend payload with only the fields actually supplied or changed, preserving existing backend values
  const backendPayload: Record<string, unknown> = {
    isComplete: isFinished,
  };
  if (partialValidation.data.stage !== undefined) {
    backendPayload.stage = partialValidation.data.stage;
  }
  if (partialValidation.data.customStage !== undefined) {
    backendPayload.customStage = partialValidation.data.customStage;
  }
  if (partialValidation.data.course !== undefined) {
    backendPayload.course = partialValidation.data.course;
  }
  if (hasInstitutionInBody) {
    backendPayload.institution = partialValidation.data.institution ?? null;
  }
  if (partialValidation.data.targetRole !== undefined) {
    backendPayload.targetRole = partialValidation.data.targetRole;
  }
  if (partialValidation.data.language !== undefined) {
    backendPayload.language = partialValidation.data.language;
  }
  if (partialValidation.data.assessmentStatus !== undefined) {
    backendPayload.assessmentStatus = partialValidation.data.assessmentStatus;
  }

  // Persist directly to PostgreSQL database
  try {
    await executeWithRouteSession(routeSession, (http) =>
      http.post("learners/onboarding", backendPayload)
    );
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      if (err.status === StatusCodes.UNAUTHORIZED) {
        return unauthorizedResponse("Your session has expired. Please sign in again.");
      }
      if (err.status === StatusCodes.FORBIDDEN) {
        return withSession(
          NextResponse.json(
            {
              success: false,
              error: "FORBIDDEN",
              message: "You do not have permission to save learner onboarding data.",
            },
            {
              status: StatusCodes.FORBIDDEN,
              headers: {
                "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
                Pragma: "no-cache",
                Expires: "0",
              },
            }
          )
        );
      }
    }

    const errorMessage = err instanceof Error ? err.message : "Failed to persist profile to database. Please retry.";
    console.error("Failed to persist onboarding profile to backend database:", err);

    const errResponse = NextResponse.json(
      {
        success: false,
        error: "DATABASE_SAVE_FAILED",
        message: errorMessage,
        profile: updatedProfile,
      },
      {
        status: StatusCodes.BAD_GATEWAY,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );

    // Keep cookie as draft fallback scoped to account
    errResponse.cookies.set({
      name: ONBOARDING_COOKIE_NAME,
      value: encodeURIComponent(JSON.stringify(draftToStore)),
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });

    return withSession(errResponse);
  }

  const response = NextResponse.json(
    {
      success: true,
      isComplete: isFinished,
      profile: updatedProfile,
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    }
  );

  // Write cookie with 30-day persistence, scoped to the current user ID
  response.cookies.set({
    name: ONBOARDING_COOKIE_NAME,
    value: encodeURIComponent(JSON.stringify(draftToStore)),
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });

  return withSession(response);
}
