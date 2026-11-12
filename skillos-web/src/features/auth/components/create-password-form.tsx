"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { HiEye, HiEyeSlash } from "react-icons/hi2";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { toast } from "sonner";

import { FluidArrowLeft } from "@/components/ui/fluid-arrow";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { PasswordStrength, PasswordMatchIndicator } from "@/components/form/password-strength";
import { cn } from "@/lib/utils";
import { appResetPassword } from "@/services/app-registration-api";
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
 * - Fields: "Create new password" & "Confirm new password" (plus 6-digit OTP separate boxes if unsupplied)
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
  const codeValue = useWatch({ control: form.control, name: "code" }) || "";

  async function handleSubmit(values: CreatePasswordFormValues) {
    setIsSubmitting(true);
    try {
      if (onSubmit) {
        await onSubmit(values);
      } else {
        const targetEmail = values.email || initialEmail;
        if (!targetEmail) {
          throw new Error("Email address is required to reset password.");
        }

        await appResetPassword({
          email: targetEmail,
          newPassword: values.newPassword,
          verificationToken: initialToken,
          code: values.code || initialCode || undefined,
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

      {/* Form Fields: Only New Password + Confirm Password (plus Email/Code if unsupplied) */}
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
              className="h-11 rounded-lg border-neutral-200 bg-white px-3.5 text-sm text-[#0F172A] placeholder:text-neutral-400 focus-visible:border-[#364DD2] focus-visible:ring-1 focus-visible:ring-[#364DD2]"
              {...form.register("email")}
            />
            {errors.email?.message && (
              <p role="alert" className="text-xs text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>
        )}

        {!initialToken && !initialCode && (
          <div className="space-y-1.5 text-left">
            <Label htmlFor="create-code" className="text-xs font-medium text-[#0F172A]">
              Verification code
            </Label>
            <div className="flex justify-center py-1">
              <InputOTP
                id="create-code"
                maxLength={6}
                value={codeValue}
                pattern={REGEXP_ONLY_DIGITS}
                inputMode="numeric"
                autoComplete="one-time-code"
                disabled={isBusy}
                onChange={(val) => form.setValue("code", val, { shouldValidate: true })}
                containerClassName="w-full justify-center"
                aria-invalid={!!errors.code}
              >
                <InputOTPGroup className="flex w-full justify-between gap-1.5 sm:gap-2">
                  {Array.from({ length: 6 }, (_, index) => (
                    <InputOTPSlot
                      key={index}
                      index={index}
                      className={cn(
                        "size-11 sm:size-12 rounded-xl first:rounded-xl last:rounded-xl border border-neutral-300 bg-white text-base sm:text-lg font-semibold text-[#0F172A] shadow-xs transition-all",
                        "data-[active=true]:border-[#364DD2] data-[active=true]:ring-2 data-[active=true]:ring-[#364DD2]/20",
                        errors.code ? "border-destructive ring-1 ring-destructive text-destructive" : ""
                      )}
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>
            {errors.code?.message && (
              <p role="alert" className="text-xs text-destructive text-center">
                {errors.code.message}
              </p>
            )}
          </div>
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
              className="h-11 rounded-lg border-neutral-200 bg-white pr-10 pl-3.5 text-sm text-[#0F172A] placeholder:text-neutral-400 focus-visible:border-[#364DD2] focus-visible:ring-1 focus-visible:ring-[#364DD2]"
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
                "h-11 rounded-lg border-neutral-200 bg-white pr-10 pl-3.5 text-sm text-[#0F172A] placeholder:text-neutral-400 focus-visible:border-[#364DD2] focus-visible:ring-1 focus-visible:ring-[#364DD2]",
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
    </div>
  );
}
