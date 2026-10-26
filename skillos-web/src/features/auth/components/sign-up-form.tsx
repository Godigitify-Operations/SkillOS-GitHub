"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { HiEye, HiEyeSlash } from "react-icons/hi2";
import { BadgeCheck } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { OtpDialog } from "@/components/form/otp-dialog";
import { PasswordStrength } from "@/components/form/password-strength";
import type { GoogleRegistrationDraft } from "@/services/google-api";

import { DIAL_CODE } from "../constants";
import { signUpSchema, type SignUpFormValues } from "../schemas/auth";
import type { useEmailVerification } from "../hooks/use-email-verification";

interface SignUpFormProps {
  initialEmail?: string;
  initialDraft?: GoogleRegistrationDraft | null;
  verification: ReturnType<typeof useEmailVerification>;
  isBusy: boolean;
  onSubmit: (values: SignUpFormValues, form: UseFormReturn<SignUpFormValues>) => Promise<void>;
}

/**
 * Modular Sign Up Form:
 * - Owns its useForm instance with zodResolver(signUpSchema)
 * - Full Name, Email (with inline OTP verify action & status badge)
 * - Phone number (+91 dial prefix), Password (with eye toggle & strength meter)
 * - Self-contained OtpDialog integration
 */
export function SignUpForm({
  initialEmail = "",
  initialDraft,
  verification,
  isBusy,
  onSubmit,
}: SignUpFormProps) {
  const [showPassword, setShowPassword] = useState(false);

  // Directly initialized with Zod validation
  const form = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    mode: "onTouched",
    defaultValues: {
      fullName: initialDraft?.fullName ?? "",
      email: initialDraft?.email ?? initialEmail,
      phone: "",
      password: "",
    },
  });

  const passwordValue = useWatch({ control: form.control, name: "password" });
  const { errors } = form.formState;

  // Sync Google OAuth draft when provided
  useEffect(() => {
    if (initialDraft) {
      if (initialDraft.fullName) {
        form.setValue("fullName", initialDraft.fullName, { shouldValidate: true });
      }
      form.setValue("email", initialDraft.email, { shouldValidate: true });
      form.clearErrors("email");
      form.setFocus("phone");
    }
  }, [initialDraft, form]);

  async function handleSendEmailCode() {
    const isValid = await form.trigger("email");
    if (!isValid) {
      form.setFocus("email");
      return;
    }
    await verification.sendCode(form.getValues("email"));
  }

  return (
    <>
      <form
        suppressHydrationWarning
        onSubmit={form.handleSubmit((values) => onSubmit(values, form))}
        className="space-y-2.5 pt-0.5"
        noValidate
      >
        {/* Field 1: Full Name */}
        <div className="space-y-1 text-left">
          <Label htmlFor="signup-fullName" className="text-xs font-normal text-[#84818A]">
            Full Name
          </Label>
          <Input
            id="signup-fullName"
            type="text"
            placeholder="John Doe"
            autoComplete="name"
            disabled={isBusy}
            className="h-10 sm:h-10.5 rounded-lg border-neutral-200 bg-white px-3.5 text-sm text-[#18181B] placeholder:text-neutral-400 focus-visible:border-[#5B2D91] focus-visible:ring-1 focus-visible:ring-[#5B2D91]"
            {...form.register("fullName")}
          />
          {errors.fullName?.message && (
            <p className="text-xs text-destructive">{errors.fullName.message}</p>
          )}
        </div>

        {/* Field 2: Email Address with Email Verification */}
        <div className="space-y-1 text-left">
          <Label htmlFor="signup-email" className="text-xs font-normal text-[#84818A]">
            Email address
          </Label>
          <div className="relative">
            <Input
              id="signup-email"
              type="email"
              placeholder="xyz@gmail.com"
              autoComplete="email"
              disabled={isBusy}
              className="h-10 sm:h-10.5 rounded-lg border-neutral-200 bg-white pr-24 pl-3.5 text-sm text-[#18181B] placeholder:text-neutral-400 focus-visible:border-[#5B2D91] focus-visible:ring-1 focus-visible:ring-[#5B2D91]"
              {...form.register("email", {
                onChange: (e) => verification.dropProofIfChanged(e.target.value),
              })}
            />
            <div className="absolute top-1/2 right-2.5 -translate-y-1/2">
              {verification.isEmailVerified ? (
                <span className="flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-600">
                  <BadgeCheck className="size-3.5" />
                  Verified
                </span>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleSendEmailCode}
                  disabled={verification.isSendingCode || isBusy}
                  className="h-7 px-2.5 text-xs font-semibold text-[#5B2D91] hover:bg-[#F3EBF9] hover:text-[#4C237C]"
                >
                  {verification.isSendingCode ? "Sending…" : "Verify"}
                </Button>
              )}
            </div>
          </div>
          {verification.proof?.source === "google" && (
            <p className="text-[11px] text-muted-foreground">
              Verified with your Google account.
            </p>
          )}
          {errors.email?.message && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>

        {/* Field 3: Phone Number (+91) */}
        <div className="space-y-1 text-left">
          <Label htmlFor="signup-phone" className="text-xs font-normal text-[#84818A]">
            Phone number
          </Label>
          <div className="flex">
            <span className="inline-flex items-center select-none rounded-l-lg border border-r-0 border-neutral-200 bg-neutral-50 px-3 text-xs font-medium text-neutral-600">
              {DIAL_CODE}
            </span>
            <Input
              id="signup-phone"
              type="tel"
              inputMode="tel"
              placeholder="9876543210"
              autoComplete="tel-national"
              disabled={isBusy}
              className="h-10 sm:h-10.5 rounded-l-none rounded-r-lg border-neutral-200 bg-white px-3.5 text-sm text-[#18181B] placeholder:text-neutral-400 focus-visible:border-[#5B2D91] focus-visible:ring-1 focus-visible:ring-[#5B2D91]"
              {...form.register("phone")}
            />
          </div>
          {errors.phone?.message && (
            <p className="text-xs text-destructive">{errors.phone.message}</p>
          )}
        </div>

        {/* Field 4: Password with Visibility Toggle */}
        <div className="space-y-1 text-left">
          <Label htmlFor="signup-password" className="text-xs font-normal text-[#84818A]">
            Password
          </Label>
          <div className="relative">
            <Input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              placeholder="Create a password"
              autoComplete="new-password"
              disabled={isBusy}
              className="h-10 sm:h-10.5 rounded-lg border-neutral-200 bg-white pr-10 pl-3.5 text-sm text-[#18181B] placeholder:text-neutral-400 focus-visible:border-[#5B2D91] focus-visible:ring-1 focus-visible:ring-[#5B2D91]"
              {...form.register("password")}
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
          {errors.password?.message && (
            <p className="text-xs text-destructive">{errors.password.message}</p>
          )}
          {passwordValue && (
            <PasswordStrength value={passwordValue} className="pt-0.5" />
          )}
        </div>

        {/* Submit Button */}
        <div className="space-y-1 pt-1.5">
          <Button
            type="submit"
            disabled={isBusy || !verification.isEmailVerified}
            className="h-10 sm:h-10.5 w-full rounded-lg bg-[#5B2D91] text-sm font-medium text-white shadow-none transition-colors hover:bg-[#4C237C] disabled:opacity-50"
          >
            {isBusy && <Spinner className="mr-2 size-4" />}
            Sign Up
          </Button>
          {!verification.isEmailVerified && (
            <p className="text-center text-[11px] text-[#84818A]">
              Verify your email address to continue.
            </p>
          )}
        </div>
      </form>

      {/* 6-Digit Email OTP Verification Dialog */}
      <OtpDialog
        key={verification.otpSession}
        open={verification.isDialogOpen}
        onOpenChange={verification.setIsDialogOpen}
        channel="email"
        destination={form.getValues("email")}
        resendSeconds={verification.resendSeconds}
        onVerify={(code) => verification.verifyCode(form.getValues("email"), code)}
        onResend={() => void verification.resendCode(form.getValues("email"))}
      />
    </>
  );
}
