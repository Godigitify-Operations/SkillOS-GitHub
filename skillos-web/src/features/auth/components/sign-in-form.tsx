"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { HiEye, HiEyeSlash } from "react-icons/hi2";

import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { FORGOT_PASSWORD_PATH } from "@/lib/routes";
import { signInSchema, type SignInFormValues } from "../schemas/auth";

interface SignInFormProps {
  initialEmail?: string;
  isBusy: boolean;
  onEmailChange?: (email: string) => void;
  onSubmit: (values: SignInFormValues) => Promise<void>;
}

/**
 * Modular Sign In Credentials Form:
 * - Email address input with accessible Label
 * - Password input with accessible Label and visibility toggle
 * - Right-aligned Forgot Password action
 * - Primary Sign In button
 */
export function SignInForm({
  initialEmail = "",
  isBusy,
  onEmailChange,
  onSubmit,
}: SignInFormProps) {
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    mode: "onTouched",
    defaultValues: { email: initialEmail, password: "" },
  });

  const { errors } = form.formState;

  return (
    <form
      suppressHydrationWarning
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4 pt-1"
      noValidate
    >
      {/* Email Address */}
      <div className="space-y-1.5 text-left">
        <Label htmlFor="signin-email" className="text-xs font-medium text-[#0F172A]">
          Email address
        </Label>
        <Input
          id="signin-email"
          type="email"
          placeholder="name@example.com"
          autoComplete="username"
          disabled={isBusy}
          className="h-11 rounded-lg border border-slate-200 bg-white px-3.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 transition-all duration-150 hover:border-slate-300 focus:border-[#435EEA] focus:ring-3 focus:ring-[#435EEA]/15 focus-visible:border-[#435EEA] focus-visible:ring-3 focus-visible:ring-[#435EEA]/15 outline-none shadow-none"
          {...form.register("email", {
            onChange: (e) => onEmailChange?.(e.target.value),
          })}
        />
        {errors.email?.message && (
          <p className="text-xs text-destructive">{errors.email.message}</p>
        )}
      </div>

      {/* Password with Accessible Label */}
      <div className="space-y-1.5 text-left">
        <Label htmlFor="signin-password" className="text-xs font-medium text-[#0F172A]">
          Password
        </Label>
        <div className="relative">
          <Input
            id="signin-password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            autoComplete="current-password"
            disabled={isBusy}
            className="h-11 rounded-lg border border-slate-200 bg-white pr-10 pl-3.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 transition-all duration-150 hover:border-slate-300 focus:border-[#435EEA] focus:ring-3 focus:ring-[#435EEA]/15 focus-visible:border-[#435EEA] focus-visible:ring-3 focus-visible:ring-[#435EEA]/15 outline-none shadow-none"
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

        {/* Forgot password - Navigates to dedicated /forgot-password route */}
        <div className="flex justify-end pt-0.5">
          <Link
            href={FORGOT_PASSWORD_PATH}
            className="text-xs text-[#64748B] hover:text-[#364DD2] hover:underline"
          >
            Forgot password?
          </Link>
        </div>
      </div>

      {/* Sign In Button */}
      <Button
        type="submit"
        disabled={isBusy}
        className="mt-2 h-11 w-full rounded-lg bg-[#364DD2] text-sm font-medium text-white shadow-none transition-colors hover:bg-[#5B72F0] active:bg-[#2838A6] disabled:bg-[#A7B7FF]"
      >
        {isBusy && <Spinner className="mr-2 size-4" />}
        Sign In
      </Button>
    </form>
  );
}
