"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { HiEye, HiEyeSlash, HiCheckCircle } from "react-icons/hi2";
import { toast } from "sonner";

import { FluidArrowLeft } from "@/components/ui/fluid-arrow";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { OtpDialog } from "@/components/form/otp-dialog";
import { PasswordStrength, PasswordMatchIndicator } from "@/components/form/password-strength";
import { cn } from "@/lib/utils";
import {
  appResetPassword,
  appVerifyCode,
  appSendVerificationCode,
} from "@/services/app-registration-api";
import { VerificationChannel, VerificationPurpose } from "@/services/types/enums";
import { getErrorMessage } from "@/services/errors";
import {
  createPasswordSchema,
  type CreatePasswordFormValues,
} from "../schemas/auth";

export interface CreatePasswordFormProps {
  initialEmail?: string;
  initialToken?: string;
  initialCode?: string;
  isBusy?: boolean;
  onBackToSignIn?: () => void;
  onSubmit?: (values: CreatePasswordFormValues) => Promise<void> | void;
  onSuccess?: () => void;
}

/**
 * Create Password Form matching Figma frame #1:1849 exactly:
 * - Title: "Create new password"
 * - Subtitle: "Please create a new password that you don’t use on any other site."
 * - Fields: "Create new password" & "Confirm new password"
 * - Verification code is taken strictly via pop up modal (OtpDialog)
 * - Button: "Change Password"
 * - Fully accessible with aria-invalid, aria-describedby, and role="alert"
 */
export function CreatePasswordForm({
  initialEmail = "",
  initialToken,
  initialCode = "",
  isBusy: parentBusy = false,
  onBackToSignIn,
  onSubmit,
  onSuccess,
}: CreatePasswordFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [verifiedToken, setVerifiedToken] = useState<string | undefined>(initialToken);
  const [verifiedCode, setVerifiedCode] = useState<string>(initialCode);
  const [isOtpDialogOpen, setIsOtpDialogOpen] = useState<boolean>(false);

  const form = useForm<CreatePasswordFormValues>({
    resolver: zodResolver(createPasswordSchema),
    mode: "onTouched",
    defaultValues: {
      email: initialEmail,
      code: initialCode,
      newPassword: "",
      confirmPassword: "",
    },
  });

  const { errors } = form.formState;
  const isBusy = parentBusy || isSubmitting;
  const newPasswordValue = useWatch({ control: form.control, name: "newPassword" }) || "";
  const confirmPasswordValue = useWatch({ control: form.control, name: "confirmPassword" }) || "";
  const emailValue = useWatch({ control: form.control, name: "email" }) || initialEmail;
  const targetEmail = (emailValue || initialEmail).trim();

  async function handleResendCode() {
    if (!targetEmail) {
      toast.error("Please provide an email address first.");
      return;
    }
    try {
      await appSendVerificationCode({
        channel: VerificationChannel.Email,
        destination: targetEmail,
        purpose: VerificationPurpose.PasswordReset,
      });
      toast.success("New verification code sent to your email.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to resend code. Please try again."));
    }
  }

  async function handleSubmit(values: CreatePasswordFormValues) {
    const effectiveEmail = (values.email || initialEmail || targetEmail).trim();
    if (!effectiveEmail) {
      form.setError("email", { message: "Email address is required." });
      return;
    }

    const activeToken = verifiedToken || initialToken;
    const activeCode = verifiedCode || values.code || initialCode;

    // If verification token or code is missing, open the pop up modal
    if (!activeToken && !activeCode) {
      setIsOtpDialogOpen(true);
      toast.info("Please enter the verification code sent to your email.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (onSubmit) {
        await onSubmit({
          ...values,
          email: effectiveEmail,
          code: activeCode || undefined,
        });
      } else {
        await appResetPassword({
          email: effectiveEmail,
          newPassword: values.newPassword,
          verificationToken: activeToken,
          code: activeCode || undefined,
        });
      }

      toast.success("Password changed successfully!", {
        description: "You can now sign in with your new password.",
      });

      onSuccess?.();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update password. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Optional top back navigation */}
      {onBackToSignIn && (
        <div className="flex items-center">
          <button
            type="button"
            onClick={onBackToSignIn}
            className="group inline-flex items-center pb-3 gap-1.5 text-xs text-[#84818A] transition-colors hover:text-[#364DD2]"
          >
            <FluidArrowLeft
              size={16}
              strokeWidth={2.4}
              className="transition-transform group-hover:-translate-x-0.5"
            />
            <span>Back to sign in</span>
          </button>
        </div>
      )}

      {/* Centered Typography Matching Figma */}
      <div className="space-y-1.5 text-center">
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-[#0F172A]">
          Create new password
        </h1>
        <p className="mx-auto max-w-[310px] text-xs sm:text-sm leading-relaxed text-[#475569]">
          Please create a new password that you don’t use on any other site.
        </p>
      </div>

      {/* Form Fields: Only New Password + Confirm Password (plus Email if unsupplied) */}
      <form
        suppressHydrationWarning
        onSubmit={form.handleSubmit(handleSubmit)}
        className="space-y-3.5 pt-2"
        noValidate
      >
        {!initialEmail && (
          <div className="space-y-1 text-left">
            <Label htmlFor="create-email" className="text-xs font-medium text-[#0F172A]">
              Email address
            </Label>
            <Input
              id="create-email"
              type="email"
              placeholder="name@example.com"
              disabled={isBusy}
              aria-invalid={!!errors.email}
              className="h-11 rounded-lg border-neutral-200 bg-white px-3.5 text-base sm:text-sm text-[#0F172A] placeholder:text-neutral-400 focus-visible:border-[#364DD2] focus-visible:ring-1 focus-visible:ring-[#364DD2]"
              {...form.register("email")}
            />
            {errors.email?.message && (
              <p role="alert" className="text-xs text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>
        )}

        {/* Verification Status Pill (when code is verified via pop up) */}
        {verifiedToken ? (
          <div className="flex items-center justify-between rounded-lg bg-emerald-50/80 px-3 py-2 text-xs text-emerald-800 border border-emerald-200/60">
            <span className="flex items-center gap-1.5 font-medium">
              <HiCheckCircle className="size-4 text-emerald-600" />
              Verification code confirmed
            </span>
            <button
              type="button"
              onClick={() => setIsOtpDialogOpen(true)}
              className="text-emerald-700 hover:text-emerald-900 underline font-medium"
            >
              Re-verify
            </button>
          </div>
        ) : (
          targetEmail && (
            <div className="flex items-center justify-between rounded-lg bg-blue-50/80 px-3 py-2 text-xs text-[#364DD2] border border-blue-200/60">
              <span>Verification code required</span>
              <button
                type="button"
                onClick={async () => {
                  await handleResendCode();
                  setIsOtpDialogOpen(true);
                }}
                className="font-semibold underline hover:text-[#2838A6] cursor-pointer"
              >
                Send Code
              </button>
            </div>
          )
        )}

        {/* Create new password */}
        <div className="space-y-1 text-left">
          <Label htmlFor="create-newPassword" className="text-xs font-medium text-[#0F172A]">
            Create new password
          </Label>
          <div className="relative">
            <Input
              id="create-newPassword"
              type={showPassword ? "text" : "password"}
              placeholder="Enter new password"
              autoComplete="new-password"
              disabled={isBusy}
              aria-invalid={!!errors.newPassword}
              aria-describedby={errors.newPassword ? "create-newPassword-error" : undefined}
              className="h-11 rounded-lg border-neutral-200 bg-white pr-10 pl-3.5 text-base sm:text-sm text-[#0F172A] placeholder:text-neutral-400 focus-visible:border-[#364DD2] focus-visible:ring-1 focus-visible:ring-[#364DD2]"
              {...form.register("newPassword")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-neutral-400 transition-colors hover:text-neutral-600"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? <HiEyeSlash className="size-5" /> : <HiEye className="size-5" />}
            </button>
          </div>
          {errors.newPassword?.message && (
            <p id="create-newPassword-error" role="alert" className="text-xs text-destructive">
              {errors.newPassword.message}
            </p>
          )}
          {newPasswordValue && <PasswordStrength value={newPasswordValue} className="pt-0.5" />}
        </div>

        {/* Confirm new password */}
        <div className="space-y-1 text-left">
          <Label htmlFor="create-confirmPassword" className="text-xs font-medium text-[#0F172A]">
            Confirm new password
          </Label>
          <div className="relative">
            <Input
              id="create-confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm new password"
              autoComplete="new-password"
              disabled={isBusy}
              aria-invalid={!!errors.confirmPassword}
              aria-describedby={errors.confirmPassword ? "create-confirmPassword-error" : undefined}
              className={cn(
                "h-11 rounded-lg border-neutral-200 bg-white pr-10 pl-3.5 text-base sm:text-sm text-[#0F172A] placeholder:text-neutral-400 focus-visible:border-[#364DD2] focus-visible:ring-1 focus-visible:ring-[#364DD2]",
                confirmPasswordValue && newPasswordValue && confirmPasswordValue === newPasswordValue && "border-emerald-500 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20",
                confirmPasswordValue && newPasswordValue && confirmPasswordValue !== newPasswordValue && "border-red-400 focus-visible:border-red-500 focus-visible:ring-red-500/20"
              )}
              {...form.register("confirmPassword")}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-neutral-400 transition-colors hover:text-neutral-600"
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              aria-pressed={showConfirmPassword}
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
            errors.confirmPassword?.message && (
              <p id="create-confirmPassword-error" role="alert" className="text-xs text-destructive">
                {errors.confirmPassword.message}
              </p>
            )
          )}
        </div>

        {/* CTA Button matching Figma text "Change Password" */}
        <Button
          type="submit"
          disabled={isBusy}
          className="mt-3 h-11 w-full rounded-lg bg-[#364DD2] text-sm font-medium text-white shadow-none transition-colors hover:bg-[#5B72F0] active:bg-[#2838A6] disabled:bg-[#A7B7FF]"
        >
          {isBusy && <Spinner className="mr-2 size-4" />}
          Change Password
        </Button>
      </form>

      {/* Verification Code Pop-up Modal */}
      <OtpDialog
        open={isOtpDialogOpen}
        onOpenChange={setIsOtpDialogOpen}
        destination={targetEmail}
        channel="email"
        confirmLabel="Verify Code"
        onVerify={async (code) => {
          try {
            const result = await appVerifyCode({
              channel: VerificationChannel.Email,
              destination: targetEmail,
              code,
              purpose: VerificationPurpose.PasswordReset,
            });

            setVerifiedToken(result.verificationToken);
            setVerifiedCode(code);
            form.setValue("code", code);
            setIsOtpDialogOpen(false);
            toast.success("Code verified successfully!");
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
