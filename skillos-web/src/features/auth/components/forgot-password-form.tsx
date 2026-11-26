"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Send } from "lucide-react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { OtpDialog } from "@/components/form/otp-dialog";
import { appSendVerificationCode, appVerifyCode } from "@/services/app-registration-api";
import { VerificationChannel, VerificationPurpose } from "@/services/types/enums";
import { getErrorMessage } from "@/services/errors";

import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "../schemas/auth";

interface ForgotPasswordFormProps {
  initialEmail?: string;
  initialStep?: "request" | "reset";
  isBusy?: boolean;
  onBackToSignIn?: () => void;
  onSuccessReset?: (email: string) => void;
  onStepChange?: (step: "request" | "reset") => void;
  onNavigateToCreatePassword?: (email: string, token?: string, code?: string) => void;
  onChangeEmail?: () => void;
}

const RESEND_COOLDOWN_SECONDS = 60;

/**
 * Lean Forgot Password Form:
 * - Collects the user's registered email address
 * - Dispatches a 6-digit verification code
 * - Opens OtpDialog pop-up modal to accept and verify OTP
 * - On successful verification, routes user to /create-password to finalize their new password
 */
export function ForgotPasswordForm({
  initialEmail = "",
  isBusy: parentBusy = false,
  onBackToSignIn,
  onNavigateToCreatePassword,
}: ForgotPasswordFormProps) {
  const [activeEmail, setActiveEmail] = useState(initialEmail);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isOtpDialogOpen, setIsOtpDialogOpen] = useState(false);

  // Form for requesting code
  const requestForm = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: "onTouched",
    defaultValues: { email: initialEmail },
  });

  const [prevInitialEmail, setPrevInitialEmail] = useState(initialEmail);
  if (initialEmail && initialEmail !== prevInitialEmail) {
    setPrevInitialEmail(initialEmail);
    setActiveEmail(initialEmail);
    requestForm.setValue("email", initialEmail);
  }

  // Countdown timer for code resend inside OtpDialog
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  const isBusy = parentBusy || isSubmitting;

  // Submit email to receive OTP
  async function handleRequestCode(values: ForgotPasswordFormValues) {
    setIsSubmitting(true);
    try {
      await appSendVerificationCode({
        channel: VerificationChannel.Email,
        destination: values.email,
        purpose: VerificationPurpose.PasswordReset,
      });

      setActiveEmail(values.email);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);

      toast.success("Verification code sent!", {
        description: `We sent a 6-digit code to ${values.email}`,
      });

      // Open the OTP pop-up dialog
      setIsOtpDialogOpen(true);
    } catch (error) {
      const message = getErrorMessage(error, "Unable to send verification code. Please try again.");
      requestForm.setError("email", { message });
      requestForm.setFocus("email");
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  // Resend OTP code from within the OtpDialog
  async function handleResendCode() {
    if (resendCooldown > 0 || isBusy) return;
    setIsSubmitting(true);
    try {
      await appSendVerificationCode({
        channel: VerificationChannel.Email,
        destination: activeEmail,
        purpose: VerificationPurpose.PasswordReset,
      });
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success("New code sent to your email.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to resend code. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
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

      {/* Request Form */}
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
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none" />
            <Input
              id="forgot-email"
              type="email"
              placeholder="name@example.com"
              autoComplete="email"
              disabled={isBusy}
              className="h-11 rounded-lg border-neutral-200 bg-white pl-10 pr-3.5 text-base sm:text-sm text-[#0F172A] placeholder:text-neutral-400 focus-visible:border-[#364DD2] focus-visible:ring-1 focus-visible:ring-[#364DD2]"
              {...requestForm.register("email")}
            />
          </div>
          {requestForm.formState.errors.email?.message && (
            <p className="text-xs text-destructive">
              {requestForm.formState.errors.email.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isBusy}
          className="h-11 w-full rounded-lg bg-[#364DD2] text-sm font-medium text-white shadow-none transition-colors hover:bg-[#5B72F0] active:bg-[#2838A6] disabled:bg-[#A7B7FF] flex items-center justify-center gap-2 cursor-pointer group"
        >
          {isBusy ? (
            <Spinner className="size-4" />
          ) : (
            <Send className="size-4 transition-transform group-hover:translate-x-0.5" />
          )}
          <span>Send Verification Code</span>
        </Button>
      </form>

      {/* Switch to Sign In */}
      <div className="pt-2 text-center text-xs text-neutral-700">
        <p>
          Just remember?{" "}
          <button
            type="button"
            onClick={onBackToSignIn}
            className="font-semibold text-[#364DD2] hover:text-[#2838A6] hover:underline cursor-pointer"
          >
            Sign in
          </button>
        </p>
      </div>

      {/* Verification Code Pop-up Modal */}
      <OtpDialog
        open={isOtpDialogOpen}
        onOpenChange={setIsOtpDialogOpen}
        destination={activeEmail}
        channel="email"
        confirmLabel="Verify Code"
        onVerify={async (code) => {
          try {
            const result = await appVerifyCode({
              channel: VerificationChannel.Email,
              destination: activeEmail,
              code,
              purpose: VerificationPurpose.PasswordReset,
            });

            setIsOtpDialogOpen(false);
            toast.success("Code verified successfully!");

            if (onNavigateToCreatePassword) {
              onNavigateToCreatePassword(activeEmail, result.verificationToken, code);
            }
            return true;
          } catch (err) {
            return getErrorMessage(err, "Invalid verification code. Please check and try again.");
          }
        }}
        onResend={handleResendCode}
      />
    </div>
  );
}
