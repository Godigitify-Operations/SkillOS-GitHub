import type { VerificationChannel, VerificationPurpose } from "./enums";

/**
 * Self-service registration DTOs — `SkillOS.Api/Features/Registration/`.
 *
 * In `types/` rather than beside `registration-api.ts` for the same reason `auth-types.ts` is: the
 * Next.js route handlers under `app/api/auth/` need these shapes to validate a body, and they must
 * not pull in a browser transport to get them.
 *
 * Every `DateTime` crosses the wire as an ISO-8601 UTC string. They are `string` here and parsed at
 * the point of use — a `Date` in a DTO is a lie about what `JSON.parse` produced.
 */

export interface SendVerificationCodeRequest {
  channel: VerificationChannel;
  /** The address or number as typed. The API normalizes it — see `VerificationDestination`. */
  destination: string;
  /** Purpose of the verification code: Registration = 1, PasswordReset = 2 */
  purpose?: VerificationPurpose;
}

export interface SendVerificationCodeResponse {
  /** When the code stops being accepted. */
  expiresAt: string;
  /**
   * When Resend becomes usable again. Sent by the API so the countdown reflects the server's
   * cooldown rather than a number hard-coded here that drifts the moment the setting changes.
   */
  resendAvailableAt: string;
}

export interface VerifyCodeRequest {
  channel: VerificationChannel;
  /** Must be the address the code was sent to — the API compares normalized forms. */
  destination: string;
  /** Exactly six digits; anything else is rejected on shape alone, without spending an attempt. */
  code: string;
  /** Purpose of the verification code: Registration = 1, PasswordReset = 2 */
  purpose?: VerificationPurpose;
}

export interface VerifyCodeResponse {
  /**
   * Proof that this address answered — the `verification_codes` row id, single-use and bound to the
   * destination it proves. It is what `POST /api/auth/register` accepts; the account cannot be
   * created without it.
   */
  verificationToken: string;
  expiresAt: string;
}

export interface ResetPasswordRequest {
  email: string;
  newPassword: string;
  code?: string;
  verificationToken?: string;
}

export interface RegisterLearnerRequest {
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  password: string;
  agreeTerms: boolean;
  /** From `verifyCode` on the Email channel. Required. */
  emailVerificationToken: string;
  /**
   * Optional while `Verification:RequirePhoneVerification` is false on the server; if supplied,
   * the server still verifies it against the `Phone` channel.
   */
  phoneVerificationToken?: string;
  /**
   * Advisory sign-up method recorded by the registration flow (`"password"` for email signup,
   * `"google"` / `"github"` when completing an OAuth-assisted registration).
   */
  signUpProvider?: "password" | "google" | "github";
}

