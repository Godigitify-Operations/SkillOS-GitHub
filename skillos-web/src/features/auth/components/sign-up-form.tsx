"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm, useWatch, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { HiEye, HiEyeSlash } from "react-icons/hi2";
import { IdCard, Mail, Lock, RotateCcw, Info, ArrowRight } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { OtpDialog } from "@/components/form/otp-dialog";
import { cn } from "@/lib/utils";
import type { GoogleRegistrationDraft } from "@/services/google-api";

import { signUpSchema, type SignUpFormValues } from "../schemas/auth";
import type { useEmailVerification } from "../hooks/use-email-verification";

interface SignUpFormProps {
  initialEmail?: string;
  initialDraft?: GoogleRegistrationDraft | null;
  verification: ReturnType<typeof useEmailVerification>;
  isBusy: boolean;
  onSubmit: (values: SignUpFormValues, form: UseFormReturn<SignUpFormValues>) => Promise<void>;
}

function getPasswordStrength(val: string): { label: string; color: string } {
  if (!val) return { label: "Idle", color: "text-[#64748B]" };
  let score = 0;
  if (val.length >= 8) score++;
  if (/[a-z]/.test(val) && /[A-Z]/.test(val)) score++;
  if (/\d/.test(val)) score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;

  if (score <= 1) return { label: "Weak", color: "text-red-600 font-medium" };
  if (score <= 3) return { label: "Good", color: "text-amber-600 font-medium" };
  return { label: "Strong", color: "text-emerald-600 font-medium" };
}

/**
 * Modern Sign Up Form matching Figma exact:
 * - Role selection: Student / Cohort vs Independent Pro
 * - Legal Full Name
 * - Academic or Enterprise Email (with subsidized curriculum hint)
 * - Create Secure Password (with live Strength indicator)
 * - Confirm Password
 * - Agreement Checkbox (Learner Terms, Privacy Policy, Academic Honor Code)
 * - Create Account & Continue CTA button
 */
export function SignUpForm({
  initialEmail = "",
  initialDraft,
  verification,
  isBusy,
  onSubmit,
}: SignUpFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<"student" | "pro">("student");

  const form = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    mode: "onTouched",
    defaultValues: {
      role: "student",
      fullName: initialDraft?.fullName ?? "",
      email: initialDraft?.email ?? initialEmail,
      password: "",
      confirmPassword: "",
      agreeTerms: false,
      phone: "",
    },
  });

  const passwordValue = useWatch({ control: form.control, name: "password" });
  const strength = getPasswordStrength(passwordValue || "");
  const { errors } = form.formState;

  // Sync Google OAuth draft when provided
  useEffect(() => {
    if (initialDraft) {
      if (initialDraft.fullName) {
        form.setValue("fullName", initialDraft.fullName, { shouldValidate: true });
      }
      form.setValue("email", initialDraft.email, { shouldValidate: true });
      form.clearErrors("email");
    }
  }, [initialDraft, form]);

  async function handleFormSubmit(values: SignUpFormValues) {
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
        className="space-y-3.5 pt-0.5"
        noValidate
      >
        {/* Role Selector: "I am signing up as" */}
        <div className="space-y-1.5 text-left">
          <label className="text-xs font-medium text-[#0F172A]">I am signing up as</label>
          <div className="grid grid-cols-2 gap-3">
            {/* Option 1: Student / Cohort */}
            <button
              type="button"
              onClick={() => {
                setSelectedRole("student");
                form.setValue("role", "student");
              }}
              className={cn(
                "flex items-start gap-2.5 rounded-xl p-3 text-left transition-all border",
                selectedRole === "student"
                  ? "bg-[#364DD2] text-white border-[#364DD2] shadow-sm"
                  : "bg-[#F8FAFC] text-[#0F172A] border-neutral-200/80 hover:bg-neutral-100/60"
              )}
            >
              <div className="pt-0.5">
                <div
                  className={cn(
                    "flex size-4 items-center justify-center rounded-full border-2",
                    selectedRole === "student" ? "border-white" : "border-neutral-400"
                  )}
                >
                  {selectedRole === "student" && <div className="size-1.5 rounded-full bg-white" />}
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-semibold leading-tight">Student / Cohort</div>
                <div
                  className={cn(
                    "text-[10.5px] leading-tight pt-1",
                    selectedRole === "student" ? "text-white/80" : "text-[#64748B]"
                  )}
                >
                  University program or campus lab
                </div>
              </div>
            </button>

            {/* Option 2: Independent Pro */}
            <button
              type="button"
              onClick={() => {
                setSelectedRole("pro");
                form.setValue("role", "pro");
              }}
              className={cn(
                "flex items-start gap-2.5 rounded-xl p-3 text-left transition-all border",
                selectedRole === "pro"
                  ? "bg-[#364DD2] text-white border-[#364DD2] shadow-sm"
                  : "bg-[#F8FAFC] text-[#0F172A] border-neutral-200/80 hover:bg-neutral-100/60"
              )}
            >
              <div className="pt-0.5">
                <div
                  className={cn(
                    "flex size-4 items-center justify-center rounded-full border-2",
                    selectedRole === "pro" ? "border-white" : "border-neutral-400"
                  )}
                >
                  {selectedRole === "pro" && <div className="size-1.5 rounded-full bg-white" />}
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-semibold leading-tight">Independent Pro</div>
                <div
                  className={cn(
                    "text-[10.5px] leading-tight pt-1",
                    selectedRole === "pro" ? "text-white/80" : "text-[#64748B]"
                  )}
                >
                  Career acceleration & credentials
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Field 1: Legal Full Name */}
        <div className="space-y-1 text-left">
          <Label htmlFor="signup-fullName" className="text-xs font-medium text-[#0F172A]">
            Legal Full Name
          </Label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
              <IdCard className="size-4" />
            </div>
            <Input
              id="signup-fullName"
              type="text"
              placeholder="e.g. Dr. Jordan Vance"
              autoComplete="name"
              disabled={isBusy}
              className="h-10 sm:h-10.5 rounded-lg border-neutral-200 bg-white pl-10 pr-3.5 text-sm text-[#0F172A] placeholder:text-neutral-400 focus-visible:border-[#364DD2] focus-visible:ring-1 focus-visible:ring-[#364DD2]"
              {...form.register("fullName")}
            />
          </div>
          {errors.fullName?.message && (
            <p className="text-xs text-destructive">{errors.fullName.message}</p>
          )}
        </div>

        {/* Field 2: Academic or Enterprise Email */}
        <div className="space-y-1 text-left">
          <Label htmlFor="signup-email" className="text-xs font-medium text-[#0F172A]">
            Academic or Enterprise Email
          </Label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
              <Mail className="size-4" />
            </div>
            <Input
              id="signup-email"
              type="email"
              placeholder="jordan.vance@mit.edu or company domain"
              autoComplete="email"
              disabled={isBusy}
              className="h-10 sm:h-10.5 rounded-lg border-neutral-200 bg-white pl-10 pr-3.5 text-sm text-[#0F172A] placeholder:text-neutral-400 focus-visible:border-[#364DD2] focus-visible:ring-1 focus-visible:ring-[#364DD2]"
              {...form.register("email", {
                onChange: (e) => verification.dropProofIfChanged(e.target.value),
              })}
            />
          </div>
          <div className="flex items-center gap-1.5 pt-0.5 text-[11px] text-emerald-700">
            <Info className="size-3.5 shrink-0 text-emerald-600" />
            <span>Use your institutional .edu / university email for subsidized curriculum access.</span>
          </div>
          {errors.email?.message && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>

        {/* Field 3: Create Secure Password */}
        <div className="space-y-1 text-left">
          <div className="flex items-center justify-between">
            <Label htmlFor="signup-password" className="text-xs font-medium text-[#0F172A]">
              Create Secure Password
            </Label>
            <span className="text-xs text-[#64748B]">
              Strength: <span className={strength.color}>{strength.label}</span>
            </span>
          </div>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
              <RotateCcw className="size-4" />
            </div>
            <Input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              disabled={isBusy}
              className="h-10 sm:h-10.5 rounded-lg border-neutral-200 bg-white pl-10 pr-10 text-sm text-[#0F172A] placeholder:text-neutral-400 focus-visible:border-[#364DD2] focus-visible:ring-1 focus-visible:ring-[#364DD2]"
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
        </div>

        {/* Field 4: Confirm Password */}
        <div className="space-y-1 text-left">
          <Label htmlFor="signup-confirmPassword" className="text-xs font-medium text-[#0F172A]">
            Confirm Password
          </Label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
              <Lock className="size-4" />
            </div>
            <Input
              id="signup-confirmPassword"
              type="password"
              placeholder="Re-type your password"
              autoComplete="new-password"
              disabled={isBusy}
              className="h-10 sm:h-10.5 rounded-lg border-neutral-200 bg-white pl-10 pr-3.5 text-sm text-[#0F172A] placeholder:text-neutral-400 focus-visible:border-[#364DD2] focus-visible:ring-1 focus-visible:ring-[#364DD2]"
              {...form.register("confirmPassword")}
            />
          </div>
          {errors.confirmPassword?.message && (
            <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>
          )}
        </div>

        {/* Checkbox: Terms of Service & Privacy Policy */}
        <div className="space-y-1 pt-0.5 text-left">
          <div className="flex items-start gap-2.5">
            <input
              type="checkbox"
              id="signup-agreeTerms"
              {...form.register("agreeTerms")}
              className="mt-0.5 size-4 rounded border-neutral-300 text-[#364DD2] accent-[#364DD2] focus:ring-[#364DD2]"
            />
            <label htmlFor="signup-agreeTerms" className="text-xs leading-relaxed text-[#475569]">
              I agree to the{" "}
              <Link href="/terms" className="font-semibold text-[#364DD2] hover:text-[#5B72F0] hover:underline">
                Learner Terms of Service
              </Link>
              ,{" "}
              <Link href="/privacy" className="font-semibold text-[#364DD2] hover:text-[#5B72F0] hover:underline">
                Privacy Policy
              </Link>
              , and the{" "}
              <Link href="/honor-code" className="font-semibold text-[#364DD2] hover:text-[#5B72F0] hover:underline">
                Academic Honor Code
              </Link>
              .
            </label>
          </div>
          {errors.agreeTerms?.message && (
            <p className="text-xs text-destructive">{errors.agreeTerms.message}</p>
          )}
        </div>

        {/* Submit CTA Button */}
        <div className="pt-2">
          <Button
            type="submit"
            disabled={isBusy || verification.isSendingCode}
            className="h-11 w-full rounded-lg bg-[#364DD2] text-sm font-semibold text-white shadow-none transition-colors hover:bg-[#5B72F0] active:bg-[#2838A6] disabled:opacity-70 flex items-center justify-center gap-2"
          >
            {isBusy && <Spinner className="size-4" />}
            <span>Create Account &amp; Continue</span>
            <ArrowRight className="size-4" />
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
          const verified = await verification.verifyCode(form.getValues("email"), code);
          if (verified === true) {
            await onSubmit(form.getValues(), form);
          }
          return verified;
        }}
        onResend={() => void verification.resendCode(form.getValues("email"))}
      />
    </>
  );
}
