"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { HiEye, HiEyeSlash, HiCheckCircle } from "react-icons/hi2";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { toast } from "sonner";

import { FluidArrowLeft } from "@/components/ui/fluid-arrow";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { cn } from "@/lib/utils";
import { PasswordStrength, PasswordMatchIndicator } from "@/components/form/password-strength";
import { appSendVerificationCode, appVerifyCode, appResetPassword } from "@/services/app-registration-api";
import { VerificationChannel, VerificationPurpose } from "@/services/types/enums";
import { getErrorMessage } from "@/services/errors";

import {
  forgotPasswordSchema,
  resetPasswordSchema,
  type ForgotPasswordFormValues,
  type ResetPasswordFormValues,
} from "../schemas/auth";

interface ForgotPasswordFormProps {
  initialEmail?: string;
  initialStep?: "request" | "reset";
  isBusy?: boolean;
  onBackToSignIn?: () => void;
  onSuccessReset?: (email: string) => void;
  onStepChange?: (step: "request" | "reset") => void;
  onNavigateToCreatePassword?: (email: string) => void;
  onChangeEmail?: () => void;
}

const RESEND_COOLDOWN_SECONDS = 60;

/**
 * Modular Forgot Password / Reset Password Form:
 * - Step 1: Request 6-digit verification code to user's registered email
 * - Step 2: Input OTP code in separate boxes, verify correctness, create new password, confirm password
 * - "Reset Password" button is strictly disabled until the verification code is confirmed correct
 * - Direct Zod schema validation for both steps
 * - Figma-compliant typography, buttons, and responsive layout
 */
export function ForgotPasswordForm({
  initialEmail = "",
  initialStep = "request",
  isBusy: parentBusy = false,
  onBackToSignIn,
  onSuccessReset,
  onStepChange,
  onNavigateToCreatePassword,
  onChangeEmail,
}: ForgotPasswordFormProps) {
  const [step, setStep] = useState<"request" | "reset">(initialStep);
  const [prevInitialStep, setPrevInitialStep] = useState(initialStep);
  if (initialStep && initialStep !== prevInitialStep) {
    setPrevInitialStep(initialStep);
    setStep(initialStep);
  }

  const [activeEmail, setActiveEmail] = useState(initialEmail);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Verification state for Step 2
  const [codeValue, setCodeValue] = useState("");
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [isCodeVerified, setIsCodeVerified] = useState(false);
  const [verifiedToken, setVerifiedToken] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);

  // Form for Step 1 (Request code)
  const requestForm = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: "onTouched",
    defaultValues: { email: initialEmail },
  });

  // Form for Step 2 (Verify code & set new password)
  const resetForm = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onChange",
    defaultValues: {
      email: initialEmail,
      code: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const [prevInitialEmail, setPrevInitialEmail] = useState(initialEmail);
  if (initialEmail && initialEmail !== prevInitialEmail) {
    setPrevInitialEmail(initialEmail);
    setActiveEmail(initialEmail);
    requestForm.setValue("email", initialEmail);
    resetForm.setValue("email", initialEmail);
  }

  // Countdown timer for code resend
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  const isBusy = parentBusy || isSubmitting;
  const newPasswordValue = useWatch({ control: resetForm.control, name: "newPassword" }) || "";
  const confirmPasswordValue = useWatch({ control: resetForm.control, name: "confirmPassword" }) || "";

  // Step 1: Submit email to receive OTP
  async function handleRequestCode(values: ForgotPasswordFormValues) {
    setIsSubmitting(true);
    try {
      await appSendVerificationCode({
        channel: VerificationChannel.Email,
        destination: values.email,
        purpose: VerificationPurpose.PasswordReset,
      });

      setActiveEmail(values.email);
      resetForm.setValue("email", values.email);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setCodeValue("");
      resetForm.setValue("code", "");
      setIsCodeVerified(false);
      setVerifiedToken(null);
      setCodeError(null);

      toast.success("Verification code sent!", {
        description: `We sent a 6-digit code to ${values.email}`,
      });

      if (onNavigateToCreatePassword) {
        onNavigateToCreatePassword(values.email);
      } else {
        setStep("reset");
        onStepChange?.("reset");
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to send verification code. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  }

  // Resend OTP code
  async function handleResendCode() {
    if (resendCooldown > 0 || isBusy || isVerifyingCode) return;
    setIsSubmitting(true);
    try {
      await appSendVerificationCode({
        channel: VerificationChannel.Email,
        destination: activeEmail,
        purpose: VerificationPurpose.PasswordReset,
      });
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setCodeValue("");
      resetForm.setValue("code", "");
      setIsCodeVerified(false);
      setVerifiedToken(null);
      setCodeError(null);
      toast.success("New code sent to your email.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to resend code. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  }

  // Verify the 6-digit OTP code against the backend
  async function handleVerifyCode(codeToVerify: string) {
    if (codeToVerify.length !== 6 || isVerifyingCode) return;
    setIsVerifyingCode(true);
    setCodeError(null);
    try {
      const verifyRes = await appVerifyCode({
        channel: VerificationChannel.Email,
        destination: activeEmail,
        code: codeToVerify,
        purpose: VerificationPurpose.PasswordReset,
      });

      setIsCodeVerified(true);
      setVerifiedToken(verifyRes.verificationToken);
      setCodeError(null);
      toast.success("Verification code confirmed!");
    } catch (error) {
      setIsCodeVerified(false);
      setVerifiedToken(null);
      const msg = getErrorMessage(error, "That code doesn't match. Check it and try again.");
      setCodeError(msg);
      toast.error(msg);
    } finally {
      setIsVerifyingCode(false);
    }
  }

  // Handle typing inside the separate OTP boxes
  function handleCodeChange(value: string) {
    setCodeValue(value);
    resetForm.setValue("code", value, { shouldValidate: true });
    setCodeError(null);

    // If previously verified, modifying any digit immediately invalidates it
    if (isCodeVerified) {
      setIsCodeVerified(false);
      setVerifiedToken(null);
    }

    // Automatically trigger verification when all 6 digits are typed or pasted
    if (value.length === 6) {
      void handleVerifyCode(value);
    }
  }

  // Step 2: Save new password (only enabled once code is verified)
  async function handleResetPassword(values: ResetPasswordFormValues) {
    if (!isCodeVerified || !verifiedToken) {
      toast.error("Please enter and verify the 6-digit code first.");
      return;
    }

    setIsSubmitting(true);
    try {
      await appResetPassword({
        email: activeEmail,
        newPassword: values.newPassword,
        verificationToken: verifiedToken,
      });

      toast.success("Password reset successfully!", {
        description: "You can now sign in with your new password.",
      });

      onSuccessReset?.(activeEmail);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to reset password. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  }

  // Reset password button is strictly disabled until the code is verified as correct
  const isResetDisabled =
    !isCodeVerified ||
    !verifiedToken ||
    isBusy ||
    isVerifyingCode ||
    !newPasswordValue ||
    !confirmPasswordValue ||
    newPasswordValue !== confirmPasswordValue ||
    !resetForm.formState.isValid;

  return (
    <div className="space-y-4">
      {step === "request" ? (
        <>
          {/* Centered Header */}
          <div className="space-y-3">
            <div className="space-y-1 text-center">
              <h2 className="text-xl font-semibold pb-4 tracking-tight text-[#0F172A]">
                Forgot password?
              </h2>
              <p className="mx-auto max-w-[400px] pb-2 text-xs leading-relaxed text-[#84818A]">
                No worries! Enter the email associated with your account and we&apos;ll send you a
                6-digit code to reset your password.
              </p>
            </div>
          </div>

          {/* Step 1 Form */}
          <form
            suppressHydrationWarning
            onSubmit={requestForm.handleSubmit(handleRequestCode)}
            className="space-y-4 pt-1"
            noValidate
          >
            <div className="space-y-1.5 text-left">
              <Label htmlFor="forgot-email" className="text-xs font-medium text-[#0F172A]">
                Email address
              </Label>
              <Input
                id="forgot-email"
                type="email"
                placeholder="name@example.com"
                autoComplete="email"
                disabled={isBusy}
                className="h-11 rounded-lg border-neutral-200 bg-white px-3.5 text-sm text-[#0F172A] placeholder:text-neutral-400 focus-visible:border-[#364DD2] focus-visible:ring-1 focus-visible:ring-[#364DD2]"
                {...requestForm.register("email")}
              />
              {requestForm.formState.errors.email?.message && (
                <p className="text-xs text-destructive">
                  {requestForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isBusy}
              className="h-11 w-full rounded-lg bg-[#364DD2] text-sm font-medium text-white shadow-none transition-colors hover:bg-[#5B72F0] active:bg-[#2838A6] disabled:bg-[#A7B7FF]"
            >
              {isBusy && <Spinner className="mr-2 size-4" />}
              Send Verification Code
            </Button>
          </form>

          {/* Switch to Sign In */}
          <div className="pt-2 text-center text-xs text-neutral-700">
            <p>
              Just remember?{" "}
              <button
                type="button"
                onClick={onBackToSignIn}
                className="font-semibold text-[#364DD2] hover:text-[#2838A6] hover:underline"
              >
                Sign in
              </button>
            </p>
          </div>
        </>
      ) : (
        <>
          {/* Back Navigation & Centered Header */}
          <div className="space-y-3">
            <div className="flex items-center">
              <button
                type="button"
                onClick={() => {
                  if (onChangeEmail) {
                    onChangeEmail();
                  } else {
                    setStep("request");
                    onStepChange?.("request");
                  }
                }}
                className="group inline-flex items-center gap-1.5 text-xs text-[#84818A] transition-colors hover:text-[#364DD2]"
              >
                <FluidArrowLeft
                  size={16}
                  strokeWidth={2.4}
                  className="transition-transform group-hover:-translate-x-0.5"
                />
                <span>Change email address</span>
              </button>
            </div>
            <div className="space-y-1 text-center">
              <h2 className="text-xl font-semibold tracking-tight text-[#0F172A]">
                Reset your password
              </h2>
              <p className="mx-auto max-w-[340px] text-xs leading-relaxed text-[#64748B]">
                Enter the 6-digit code sent to{" "}
                <strong className="font-medium text-neutral-800">{activeEmail}</strong> and choose
                a new password.
              </p>
            </div>
          </div>

          {/* Step 2 Form */}
          <form
            suppressHydrationWarning
            onSubmit={resetForm.handleSubmit(handleResetPassword)}
            className="space-y-3.5 pt-1"
            noValidate
          >
            {/* 6-Digit Code with Separate Boxes */}
            <div className="space-y-2 text-left">
              <div className="flex items-center justify-between">
                <Label htmlFor="reset-otp" className="text-xs font-medium text-[#0F172A]">
                  Verification code
                </Label>
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={resendCooldown > 0 || isBusy || isVerifyingCode}
                  className="text-xs font-medium text-[#364DD2] hover:text-[#2838A6] hover:underline disabled:text-neutral-400 disabled:no-underline"
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
                </button>
              </div>

              {/* Separate OTP Input Boxes */}
              <div className="flex justify-center py-1">
                <InputOTP
                  id="reset-otp"
                  maxLength={6}
                  value={codeValue}
                  pattern={REGEXP_ONLY_DIGITS}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  disabled={isBusy || isVerifyingCode}
                  onChange={handleCodeChange}
                  containerClassName="w-full justify-center"
                  aria-invalid={!!codeError}
                >
                  <InputOTPGroup className="flex w-full justify-between gap-1.5 sm:gap-2">
                    {Array.from({ length: 6 }, (_, index) => (
                      <InputOTPSlot
                        key={index}
                        index={index}
                        className={cn(
                          "size-11 sm:size-12 rounded-xl first:rounded-xl last:rounded-xl border border-neutral-300 bg-white text-base sm:text-lg font-semibold text-[#0F172A] shadow-xs transition-all",
                          "data-[active=true]:border-[#364DD2] data-[active=true]:ring-2 data-[active=true]:ring-[#364DD2]/20",
                          codeError ? "border-destructive ring-1 ring-destructive text-destructive" : "",
                          isCodeVerified ? "border-emerald-500 bg-emerald-50/40 text-emerald-700 ring-1 ring-emerald-500" : ""
                        )}
                      />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>

              {/* Live Status Indicators */}
              {isVerifyingCode && (
                <div className="flex items-center justify-center gap-1.5 text-xs text-[#364DD2] pt-0.5">
                  <Spinner className="size-3.5" />
                  <span>Checking verification code...</span>
                </div>
              )}

              {isCodeVerified && !codeError && !isVerifyingCode && (
                <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-600 pt-0.5">
                  <HiCheckCircle className="size-4" />
                  <span>Code verified successfully</span>
                </div>
              )}

              {codeError && (
                <p role="alert" className="text-center text-xs font-medium text-destructive pt-0.5">
                  {codeError}
                </p>
              )}
            </div>

            {/* New Password */}
            <div className="space-y-1 text-left">
              <Label htmlFor="reset-newPassword" className="text-xs font-medium text-[#0F172A]">
                New password
              </Label>
              <div className="relative">
                <Input
                  id="reset-newPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  disabled={isBusy}
                  className="h-10.5 rounded-lg border-neutral-200 bg-white pr-10 pl-3.5 text-sm text-[#0F172A] placeholder:text-neutral-400 focus-visible:border-[#364DD2] focus-visible:ring-1 focus-visible:ring-[#364DD2]"
                  {...resetForm.register("newPassword")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-neutral-400 transition-colors hover:text-neutral-600"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <HiEyeSlash className="size-5" /> : <HiEye className="size-5" />}
                </button>
              </div>
              {resetForm.formState.errors.newPassword?.message && (
                <p className="text-xs text-destructive">
                  {resetForm.formState.errors.newPassword.message}
                </p>
              )}
              {newPasswordValue && <PasswordStrength value={newPasswordValue} className="pt-0.5" />}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1 text-left">
              <Label htmlFor="reset-confirmPassword" className="text-xs font-medium text-[#0F172A]">
                Confirm password
              </Label>
              <div className="relative">
                <Input
                  id="reset-confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your new password"
                  autoComplete="new-password"
                  disabled={isBusy}
                  className={cn(
                    "h-10.5 rounded-lg border-neutral-200 bg-white pr-10 pl-3.5 text-sm text-[#0F172A] placeholder:text-neutral-400 focus-visible:border-[#364DD2] focus-visible:ring-1 focus-visible:ring-[#364DD2]",
                    confirmPasswordValue && newPasswordValue && confirmPasswordValue === newPasswordValue && "border-emerald-500 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20",
                    confirmPasswordValue && newPasswordValue && confirmPasswordValue !== newPasswordValue && "border-red-400 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                  )}
                  {...resetForm.register("confirmPassword")}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-neutral-400 transition-colors hover:text-neutral-600"
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? (
                    <HiEyeSlash className="size-5" />
                  ) : (
                    <HiEye className="size-5" />
                  )}
                </button>
              </div>
              {confirmPasswordValue ? (
                <PasswordMatchIndicator password={newPasswordValue} confirmPassword={confirmPasswordValue} />
              ) : (
                resetForm.formState.errors.confirmPassword?.message && (
                  <p className="text-xs text-destructive">
                    {resetForm.formState.errors.confirmPassword.message}
                  </p>
                )
              )}
            </div>

            {/* Reset Password Action Button */}
            <Button
              type="submit"
              disabled={isResetDisabled}
              className="mt-2 h-11 w-full rounded-lg bg-[#364DD2] text-sm font-medium text-white shadow-none transition-colors hover:bg-[#5B72F0] active:bg-[#2838A6] disabled:bg-[#A7B7FF] disabled:cursor-not-allowed"
            >
              {isBusy && <Spinner className="mr-2 size-4" />}
              Reset Password
            </Button>

            {!isCodeVerified && (
              <p className="text-center text-[11px] text-[#84818A] pt-0.5">
                Enter the correct 6-digit verification code above to enable password reset.
              </p>
            )}
          </form>
        </>
      )}
    </div>
  );
}
