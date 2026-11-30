"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm, useWatch, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Check } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Spinner } from "@/components/ui/spinner";
import { OtpDialog } from "@/components/form/otp-dialog";
import { PasswordStrength, PasswordMatchIndicator } from "@/components/form/password-strength";
import { PhoneValidation } from "@/components/form/phone-validation";
import { cn } from "@/lib/utils";
import type { GoogleRegistrationDraft } from "@/services/google-api";
import type { GitHubRegistrationDraft } from "@/services/github-api";

import { signUpSchema, type SignUpFormValues } from "../schemas/auth";
import type { useEmailVerification } from "../hooks/use-email-verification";

interface SignUpFormProps {
  initialEmail?: string;
  initialDraft?: GoogleRegistrationDraft | GitHubRegistrationDraft | null;
  verification: ReturnType<typeof useEmailVerification>;
  isBusy: boolean;
  onSubmit: (values: SignUpFormValues, form: UseFormReturn<SignUpFormValues>) => Promise<void>;
  onBack?: () => void;
}

/**
 * Modern Sign Up Form matching exact design:
 * - Title & Google/GitHub OAuth above
 * - "Tell us a little about yourself" section heading
 * - Name and Last Name (2 columns)
 * - Email with green validation/verification checkmark
 * - Mobile number with green validation checkmark
 * - Password & Confirm Password with outlined eye toggles
 * - Go back & Continue buttons
 * - Terms & Conditions, Privacy Policy, and SkillOS account updates disclaimer below
 */
export function SignUpForm({
  initialEmail = "",
  initialDraft,
  verification,
  isBusy,
  onSubmit,
  onBack,
}: SignUpFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const form = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    mode: "onTouched",
    defaultValues: {
      firstName: initialDraft?.fullName?.split(" ")[0] ?? "",
      lastName: initialDraft?.fullName?.split(" ").slice(1).join(" ") ?? "",
      fullName: initialDraft?.fullName ?? "",
      email: initialDraft?.email ?? initialEmail,
      phone: "",
      password: "",
      confirmPassword: "",
      agreeTerms: false,
    },
  });

  const emailValue = useWatch({ control: form.control, name: "email" }) || "";
  const phoneValue = useWatch({ control: form.control, name: "phone" }) || "";
  const passwordValue = useWatch({ control: form.control, name: "password" }) || "";
  const confirmPasswordValue = useWatch({ control: form.control, name: "confirmPassword" }) || "";
  const agreeTermsValue = useWatch({ control: form.control, name: "agreeTerms" }) || false;
  const { errors } = form.formState;

  // Sync Google OAuth draft when provided
  useEffect(() => {
    if (initialDraft) {
      if (initialDraft.fullName) {
        const parts = initialDraft.fullName.trim().split(" ");
        form.setValue("firstName", parts[0] || "", { shouldValidate: true });
        form.setValue("lastName", parts.slice(1).join(" ") || "", { shouldValidate: true });
        form.setValue("fullName", initialDraft.fullName, { shouldValidate: true });
      }
      form.setValue("email", initialDraft.email, { shouldValidate: true });
      form.clearErrors("email");
    }
  }, [initialDraft, form]);

  async function handleVerifyEmail() {
    const emailToVerify = form.getValues("email")?.trim();
    if (!emailToVerify) {
      form.setError("email", { message: "Please enter your email to verify" });
      return;
    }
    const isEmailValid = await form.trigger("email");
    if (!isEmailValid) {
      return;
    }

    await verification.sendCode(emailToVerify);
  }

  async function handleFormSubmit(values: SignUpFormValues) {
    values.fullName = `${values.firstName} ${values.lastName}`.trim();

    // If email is not yet verified, trigger verification OTP code
    if (!verification.isEmailVerified) {
      await verification.sendCode(values.email);
      return;
    }
    await onSubmit(values, form);
  }

  return (
    <>
      <form
        suppressHydrationWarning
        onSubmit={form.handleSubmit(handleFormSubmit)}
        className="space-y-2.5 sm:space-y-3 pt-0"
        noValidate
      >
        {/* Section Heading */}
        <h3 className="text-[13px] sm:text-sm font-semibold text-[#0F172A] text-left pt-0.5 pb-0.5">
          Tell us a little about yourself
        </h3>

        {/* Fields 1 & 2: Name and Last Name (Side by side) */}
        <div className="grid grid-cols-2 gap-2.5 text-left">
          <div className="space-y-1">
            <Label htmlFor="signup-firstName" className="text-xs font-medium text-[#0F172A]">
              Name
            </Label>
            <Input
              id="signup-firstName"
              type="text"
              placeholder="First name"
              autoComplete="given-name"
              disabled={isBusy}
              className="h-10 sm:h-10.5 rounded-lg border border-slate-200 bg-white px-3.5 text-base sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all duration-150 hover:border-slate-300 focus:border-[#435EEA] focus:ring-3 focus:ring-[#435EEA]/15 focus-visible:border-[#435EEA] focus-visible:ring-3 focus-visible:ring-[#435EEA]/15 outline-none shadow-none"
              {...form.register("firstName")}
            />
            {errors.firstName?.message && (
              <p className="text-[11px] text-destructive">{errors.firstName.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <Label htmlFor="signup-lastName" className="text-xs font-medium text-[#0F172A]">
              Last Name
            </Label>
            <Input
              id="signup-lastName"
              type="text"
              placeholder="Last name"
              autoComplete="family-name"
              disabled={isBusy}
              className="h-10 sm:h-10.5 rounded-lg border border-slate-200 bg-white px-3.5 text-base sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all duration-150 hover:border-slate-300 focus:border-[#435EEA] focus:ring-3 focus:ring-[#435EEA]/15 focus-visible:border-[#435EEA] focus-visible:ring-3 focus-visible:ring-[#435EEA]/15 outline-none shadow-none"
              {...form.register("lastName")}
            />
            {errors.lastName?.message && (
              <p className="text-[11px] text-destructive">{errors.lastName.message}</p>
            )}
          </div>
        </div>

        {/* Field 3: Email (Academic or Enterprise Email) */}
        <div className="space-y-1 text-left">
          <Label htmlFor="signup-email" className="text-xs font-medium text-[#0F172A]">
            Email (Academic or Enterprise Email)
          </Label>
          <div className="relative flex items-center">
            <Input
              id="signup-email"
              type="email"
              placeholder="name@university.edu or enterprise email"
              autoComplete="email"
              disabled={isBusy}
              className={cn(
                "h-10 sm:h-10.5 rounded-lg border border-slate-200 bg-white px-3.5 text-base sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all duration-150 hover:border-slate-300 focus:border-[#435EEA] focus:ring-3 focus:ring-[#435EEA]/15 focus-visible:border-[#435EEA] focus-visible:ring-3 focus-visible:ring-[#435EEA]/15 outline-none shadow-none",
                verification.isEmailVerified ? "pr-24" : "pr-20"
              )}
              {...form.register("email", {
                onChange: (e) => verification.dropProofIfChanged(e.target.value),
              })}
            />
            <div className="absolute inset-y-0 right-1.5 flex items-center">
              {verification.isEmailVerified ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-emerald-600 border border-emerald-200">
                  <Check className="size-3.5 stroke-[2.5]" />
                  Verified
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleVerifyEmail}
                  disabled={isBusy || verification.isSendingCode || !emailValue.trim()}
                  className="inline-flex items-center justify-center rounded bg-[#3148D0] px-3 py-1 text-[11px] sm:text-xs font-medium text-white transition-colors hover:bg-[#2838A6] active:bg-[#1E297A] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-none"
                  title="Verify email"
                >
                  {verification.isSendingCode ? (
                    <Spinner className="size-3 text-white" />
                  ) : (
                    "Verify"
                  )}
                </button>
              )}
            </div>
          </div>
          {errors.email?.message && (
            <p className="text-[11px] text-destructive">{errors.email.message}</p>
          )}
        </div>

        {/* Field 4: Mobile number */}
        <div className="space-y-1 text-left">
          <Label htmlFor="signup-phone" className="text-xs font-medium text-[#0F172A]">
            Mobile number
          </Label>
          <Input
            id="signup-phone"
            type="tel"
            placeholder="+1 (555) 000-0000"
            autoComplete="tel"
            disabled={isBusy}
            className="h-10 sm:h-10.5 rounded-lg border border-slate-200 bg-white px-3.5 text-base sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all duration-150 hover:border-slate-300 focus:border-[#435EEA] focus:ring-3 focus:ring-[#435EEA]/15 focus-visible:border-[#435EEA] focus-visible:ring-3 focus-visible:ring-[#435EEA]/15 outline-none shadow-none"
            {...form.register("phone")}
          />
          {phoneValue ? (
            <PhoneValidation value={phoneValue} />
          ) : (
            errors.phone?.message && (
              <p className="text-[11px] text-destructive">{errors.phone.message}</p>
            )
          )}
        </div>

        {/* Field 5: Password */}
        <div className="space-y-1.5 text-left">
          <Label htmlFor="signup-password" className="text-xs font-medium text-[#0F172A]">
            Password
          </Label>
          <div className="relative">
            <Input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              placeholder="Create a strong password"
              autoComplete="new-password"
              disabled={isBusy}
              className="h-10 sm:h-10.5 rounded-lg border border-slate-200 bg-white px-3.5 pr-10 text-base sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all duration-150 hover:border-slate-300 focus:border-[#435EEA] focus:ring-3 focus:ring-[#435EEA]/15 focus-visible:border-[#435EEA] focus-visible:ring-3 focus-visible:ring-[#435EEA]/15 outline-none shadow-none"
              {...form.register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-500 hover:text-slate-700 transition-colors cursor-pointer"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="size-4.5 stroke-[1.8]" /> : <Eye className="size-4.5 stroke-[1.8]" />}
            </button>
          </div>
          {passwordValue ? (
            <PasswordStrength value={passwordValue} className="pt-1" />
          ) : (
            errors.password?.message && (
              <p className="text-[11px] text-destructive">{errors.password.message}</p>
            )
          )}
        </div>

        {/* Field 6: Confirm Password */}
        <div className="space-y-1.5 text-left">
          <Label htmlFor="signup-confirmPassword" className="text-xs font-medium text-[#0F172A]">
            Confirm Password
          </Label>
          <div className="relative">
            <Input
              id="signup-confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm your password"
              autoComplete="new-password"
              disabled={isBusy}
              className={cn(
                "h-10 sm:h-10.5 rounded-lg border border-slate-200 bg-white px-3.5 pr-10 text-base sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all duration-150 hover:border-slate-300 focus:border-[#435EEA] focus:ring-3 focus:ring-[#435EEA]/15 focus-visible:border-[#435EEA] focus-visible:ring-3 focus-visible:ring-[#435EEA]/15 outline-none shadow-none",
                confirmPasswordValue && passwordValue && confirmPasswordValue === passwordValue && "border-emerald-500 focus:border-emerald-500 focus:ring-emerald-500/15 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/15",
                confirmPasswordValue && passwordValue && confirmPasswordValue !== passwordValue && "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15 focus-visible:border-rose-500 focus-visible:ring-rose-500/15"
              )}
              {...form.register("confirmPassword")}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-500 hover:text-slate-700 transition-colors cursor-pointer"
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
            >
              {showConfirmPassword ? <EyeOff className="size-4.5 stroke-[1.8]" /> : <Eye className="size-4.5 stroke-[1.8]" />}
            </button>
          </div>
          {confirmPasswordValue ? (
            <PasswordMatchIndicator password={passwordValue} confirmPassword={confirmPasswordValue} />
          ) : (
            errors.confirmPassword?.message && (
              <p className="text-[11px] text-destructive">{errors.confirmPassword.message}</p>
            )
          )}
        </div>

        {/* Terms of Service Checkbox */}
        <div className="pt-1">
          <div className="flex items-start gap-2.5">
            <Checkbox
              id="agreeTerms"
              checked={Boolean(agreeTermsValue)}
              onCheckedChange={(checked) => {
                form.setValue("agreeTerms", Boolean(checked), { shouldValidate: true });
              }}
              className="mt-0.5"
            />
            <label htmlFor="agreeTerms" className="text-xs text-[#64748B] cursor-pointer select-none leading-relaxed">
              I agree to the{" "}
              <Link href="/terms" target="_blank" className="font-medium text-[#3148D0] hover:underline">
                Terms and Conditions
              </Link>{" "}
              and{" "}
              <Link href="/privacy" target="_blank" className="font-medium text-[#3148D0] hover:underline">
                Privacy Policy
              </Link>
              .
            </label>
          </div>
          {errors.agreeTerms?.message && (
            <p className="mt-1 text-[11px] text-destructive">{errors.agreeTerms.message}</p>
          )}
        </div>

        {/* Action Buttons: Go back & Continue */}
        <div className="flex items-center gap-2.5 pt-2">
          {onBack && (
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              disabled={isBusy}
              className="h-10 sm:h-10.5 w-[115px] sm:w-[125px] shrink-0 rounded-lg border border-slate-200 bg-white font-medium text-xs sm:text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer shadow-none"
            >
              Go back
            </Button>
          )}
          <Button
            type="submit"
            disabled={isBusy || verification.isSendingCode}
            className={cn(
              "h-10 sm:h-10.5 rounded-lg bg-[#3148D0] text-xs sm:text-sm font-medium text-white shadow-none transition-colors hover:bg-[#2838A6] active:bg-[#1E297A] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer",
              onBack ? "flex-1" : "w-full"
            )}
          >
            {isBusy && <Spinner className="size-3.5" />}
            <span>Continue</span>
          </Button>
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
        onVerify={async (code) => {
          const res = await verification.verifyCode(form.getValues("email"), code);
          if (typeof res === "string") {
            form.setError("email", { message: res });
            form.setFocus("email");
          }
          return res;
        }}
        onResend={() => void verification.resendCode(form.getValues("email"))}
      />
    </>
  );
}
