import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";
import type { LoginResponse } from "./types/auth-types";
import type {
  RegisterLearnerRequest,
  ResetPasswordRequest,
  SendVerificationCodeRequest,
  SendVerificationCodeResponse,
  VerifyCodeRequest,
  VerifyCodeResponse,
} from "./types/registration-types";

/**
 * The three anonymous endpoints behind self-service signup.
 *
 * PURE, like `auth-api.ts`: it takes an `Http` rather than importing one — and both sides wire it up,
 * which is the reason it is written this way. The server does (`anonymousApi.registration` in
 * api/server.ts) because `register` answers with a token pair whose refresh half must land in an
 * httpOnly cookie; the browser does (`publicApi.registration` in api/client.ts) for the other two,
 * which it calls straight on the .NET API. One definition, two transports — see
 * `app-registration-api.ts` for which call takes which.
 *
 * The order is the flow, and it is not optional: send issues a code, verify exchanges the code for a
 * token, and register spends that token. The account does not exist until the last call.
 */

export type {
  RegisterLearnerRequest,
  ResetPasswordRequest,
  SendVerificationCodeRequest,
  SendVerificationCodeResponse,
  VerifyCodeRequest,
  VerifyCodeResponse,
} from "./types/registration-types";

export function createRegistrationApi(http: Http) {
  return {
    /**
     * Mails a six-digit code to an address.
     *
     * Answers identically whether or not an account already uses it — deliberately, or this would be
     * a free account-enumeration oracle. The duplicate surfaces at `register`, where the caller has
     * already proven they hold the mailbox. Rate limited per destination, so the failures worth
     * showing verbatim are `VERIF_007` (too soon) and `VERIF_008` (hourly limit).
     */
    sendCode: (body: SendVerificationCodeRequest) =>
      http.post<SendVerificationCodeResponse, SendVerificationCodeRequest>(
        API_PATH.REGISTRATION.SEND_CODE,
        body,
      ),

    /**
     * Exchanges a code for proof of address.
     *
     * Only the newest unspent code for the destination is checked, and there are five attempts
     * against it. A repeat of an already-successful verify returns the same token rather than an
     * error, so a double-tapped button does not strand someone who actually succeeded.
     */
    verifyCode: (body: VerifyCodeRequest) =>
      http.post<VerifyCodeResponse, VerifyCodeRequest>(API_PATH.REGISTRATION.VERIFY_CODE, body),

    /**
     * Self-service password reset using email verification token or direct one-time code.
     */
    resetPassword: (body: ResetPasswordRequest) =>
      http.post<boolean, ResetPasswordRequest>(API_PATH.REGISTRATION.RESET_PASSWORD, body),

    /**
     * Creates the account and signs it in — the response is a full `LoginResponse`.
     *
     * The role is `SystemRoles.Learner`, chosen by the API's handler and not a field of the request:
     * an anonymous caller who could name their own role could name the administrator's.
     */
    register: (body: RegisterLearnerRequest) =>
      http.post<LoginResponse, RegisterLearnerRequest>(API_PATH.REGISTRATION.REGISTER, body),
  };
}

export type RegistrationApi = ReturnType<typeof createRegistrationApi>;
