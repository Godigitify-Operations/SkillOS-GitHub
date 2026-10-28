import { StatusCodes } from "http-status-codes";
import { publicApi } from "@/api/client";
import { routesHttp } from "@/api/transports/app-routes";
import { API_PATH } from "./apipath";
import { seedAccessToken } from "./app-auth-api";
import { ApiError } from "./errors";
import type { AccessTokenResponse } from "./types/auth-types";
import type {
  RegisterLearnerRequest,
  ResetPasswordRequest,
  SendVerificationCodeRequest,
  SendVerificationCodeResponse,
  VerifyCodeRequest,
  VerifyCodeResponse,
} from "./types/registration-types";

/**
 * The register screen's three calls, as the browser makes them.
 *
 * **Two of the three go straight to the .NET API** on `publicDirectHttp`; only `appRegister` posts to
 * a route on this app. That asymmetry is the rule, not an accident: a Route Handler earns its hop by
 * doing something the browser cannot, and register's is that its answer carries a refresh token which
 * has to become an httpOnly cookie. Send and verify do nothing of the kind — they are anonymous,
 * their answers are plain JSON, and forwarding them bought a second server on the path for nothing.
 *
 * What moving them gave up, so it is not rediscovered as a bug: the deleted handlers ran a zod check
 * (a channel enum, and `/^\d{6}$/` on the code) before calling the API. The real path never depended
 * on it — `OtpDialog` submits only when six digits matching `REGEXP_ONLY_DIGITS` are present, and the
 * API validates every field again — so the check only ever caught hand-written requests, which are
 * the API's business rather than ours.
 *
 * All three throw `ApiError` on failure, carrying the API's own localized message and error code.
 * The codes worth branching on are in `ErrorCode` — `VERIF_006` (the proof no longer holds, so send
 * the user back to Verify) and `USER_002` / `USER_013` (that address or number is taken, which
 * belongs on the field rather than at the top of the form).
 */

/** The register route's response body. Same shape as sign-in's. */
export interface RegisterResult {
  userId: string;
  /** The new session's access token — see `LoginResult.accessToken`. */
  accessToken?: AccessTokenResponse;
}

export async function appSendVerificationCode(
  request: SendVerificationCodeRequest,
): Promise<SendVerificationCodeResponse> {
  const response = await publicApi.registration.sendCode(request);
  return required(response.data, "Sending the verification code");
}

export async function appVerifyCode(request: VerifyCodeRequest): Promise<VerifyCodeResponse> {
  const response = await publicApi.registration.verifyCode(request);
  return required(response.data, "Verifying the code");
}

export async function appResetPassword(request: ResetPasswordRequest): Promise<boolean> {
  const response = await publicApi.registration.resetPassword(request);
  return required(response.data, "Resetting password");
}

/** Creates the account AND establishes the session cookie — the caller is signed in afterwards. */
export async function appRegister(request: RegisterLearnerRequest): Promise<RegisterResult> {
  const response = await routesHttp.post<RegisterResult, RegisterLearnerRequest>(
    API_PATH.APP.REGISTER,
    request,
  );
  const result = required(response.data, "Creating the account");
  seedAccessToken(result.accessToken);
  return result;
}

/**
 * A 2xx with no payload where one was promised.
 *
 * `ApiResponse.data` is typed non-optional but is `undefined` for a 204 or an empty body, so every
 * one of these would otherwise read a property off `undefined` a line later — a TypeError blamed on
 * the form rather than on the response that caused it. `appLogin` substitutes an empty id for the
 * same case; here there is no harmless empty value, so this throws the error type callers already
 * handle.
 */
function required<T>(data: T | undefined, what: string): T {
  if (data === undefined || data === null) {
    throw new ApiError({
      status: StatusCodes.BAD_GATEWAY,
      message: `${what} did not return a result. Please try again.`,
    });
  }
  return data;
}
