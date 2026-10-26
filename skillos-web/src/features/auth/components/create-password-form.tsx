"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { HiEye, HiEyeSlash } from "react-icons/hi2";
import { toast } from "sonner";

import { FluidArrowLeft } from "@/components/ui/fluid-arrow";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { PasswordStrength } from "@/components/form/password-strength";
import {
  createPasswordSchema,
  type CreatePasswordFormValues,
} from "../schemas/auth";

export interface CreatePasswordFormProps {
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
 * - Button: "Change Password"
 * - Fully accessible with aria-invalid, aria-describedby, and role="alert"
 */
export function CreatePasswordForm({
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
      newPassword: "",
      confirmPassword: "",
    },
  });

  const { errors } = form.formState;
  const isBusy = parentBusy || isSubmitting;
  const newPasswordValue = useWatch({ control: form.control, name: "newPassword" });

  async function handleSubmit(values: CreatePasswordFormValues) {
    setIsSubmitting(true);
    try {
      if (onSubmit) {
        await onSubmit(values);
      } else {
        // Fallback default simulation
        await new Promise((resolve) => setTimeout(resolve, 600));
      }

      toast.success("Password changed successfully!", {
        description: "You can now sign in with your new password.",
      });

      onSuccess?.();
    } catch {
      toast.error("Failed to update password. Please try again.");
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
            className="group inline-flex items-center pb-3 gap-1.5 text-xs text-[#84818A] transition-colors hover:text-[#5B2D91]"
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
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-[#202020]">
          Create new password
        </h1>
        <p className="mx-auto max-w-[310px] text-xs sm:text-sm leading-relaxed text-[#47464A]">
          Please create a new password that you don’t use on any other site.
        </p>
      </div>

      {/* Form Fields: Only New Password + Confirm Password */}
      <form
        suppressHydrationWarning
        onSubmit={form.handleSubmit(handleSubmit)}
        className="space-y-3.5 pt-2"
        noValidate
      >
        {/* Create new password */}
        <div className="space-y-1 text-left">
          <Label htmlFor="create-newPassword" className="text-xs font-normal text-[#84818A]">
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
              className="h-11 rounded-lg border-neutral-200 bg-white pr-10 pl-3.5 text-sm text-[#18181B] placeholder:text-neutral-400 focus-visible:border-[#5B2D91] focus-visible:ring-1 focus-visible:ring-[#5B2D91]"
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
          <Label htmlFor="create-confirmPassword" className="text-xs font-normal text-[#84818A]">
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
              className="h-11 rounded-lg border-neutral-200 bg-white pr-10 pl-3.5 text-sm text-[#18181B] placeholder:text-neutral-400 focus-visible:border-[#5B2D91] focus-visible:ring-1 focus-visible:ring-[#5B2D91]"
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
          {errors.confirmPassword?.message && (
            <p id="create-confirmPassword-error" role="alert" className="text-xs text-destructive">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        {/* CTA Button matching Figma text "Change Password" */}
        <Button
          type="submit"
          disabled={isBusy}
          className="mt-3 h-11 w-full rounded-lg bg-[#5B2D91] text-sm font-medium text-white shadow-none transition-colors hover:bg-[#4C237C]"
        >
          {isBusy && <Spinner className="mr-2 size-4" />}
          Change Password
        </Button>
      </form>
    </div>
  );
}
