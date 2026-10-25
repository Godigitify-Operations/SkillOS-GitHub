"use client";

import { useCallback, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { HiEye, HiEyeSlash } from "react-icons/hi2";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";

import { HOME_PATH } from "@/lib/routes";
import { appLogin } from "@/services/app-auth-api";
import { getErrorMessage } from "@/services/errors";
import { GoogleAuthMode } from "@/services/google-api";
import { comingSoon } from "../constants";
import { SocialSignIn } from "./social-sign-in";
import { signInSchema, type SignInFormValues } from "../schemas/auth";

interface SignInCardProps {
  redirectTo?: string;
  onSuccess?: () => void;
}

/**
 * Pixel-perfect SignInCard matching Figma frame 1:2:
 * - Centered "Sign in" title
 * - Google & GitHub social auth buttons
 * - "or" divider
 * - Subtle gray labels ("Email address", "Password")
 * - Password visibility toggle
 * - Right-aligned "Forgot password?"
 * - Purple "Sign in" button (#5B2D91)
 * - Centered "New user? Create an account" link below the button
 * - Centered Terms & Privacy policy notice
 */
export function SignInCard({ redirectTo, onSuccess }: SignInCardProps = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [isNavigating, startNavigating] = useTransition();

  const form = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  });

  const isSubmitting = form.formState.isSubmitting || isNavigating;
  const errors = form.formState.errors;

  async function onSubmit(values: SignInFormValues) {
    setFormError(null);
    try {
      await appLogin({
        userName: values.email,
        password: values.password,
      });

      const next = redirectTo ? null : searchParams.get("next");
      const entry = redirectTo ?? (next ? `${HOME_PATH}?${new URLSearchParams({ next })}` : HOME_PATH);

      onSuccess?.();
      startNavigating(() => {
        router.replace(entry);
        router.refresh();
      });
    } catch (error) {
      setFormError(getErrorMessage(error, "Sign in failed. Please check your credentials."));
    }
  }

  const handleGoogleError = useCallback((_code: string, message: string) => {
    setFormError(message);
  }, []);

  return (
    <Card className="w-full max-w-[430px] rounded-[28px] border border-neutral-100 bg-white p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] sm:p-8">
      {/* 1. Centered Title */}
      <CardHeader className="p-0 pb-5 text-center">
        <CardTitle className="text-center text-2xl font-semibold tracking-tight text-[#18181B]">
          Sign in
        </CardTitle>
      </CardHeader>

      <CardContent className="p-0 space-y-4">
        {/* 2. Social OAuth Buttons (Google & GitHub) + "or" separator */}
        <SocialSignIn
          mode={GoogleAuthMode.SignIn}
          next={redirectTo ?? searchParams.get("next") ?? undefined}
          onError={handleGoogleError}
          onSuccess={onSuccess}
          separatorPosition="below"
        />

        {/* Form Error Alert */}
        {formError && (
          <Alert variant="destructive" className="rounded-xl py-2.5">
            <AlertDescription className="text-xs">{formError}</AlertDescription>
          </Alert>
        )}

        {/* 3. Credentials Form with Clean Spacing */}
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-1" noValidate>
          {/* Email Address Field */}
          <div className="space-y-1.5 text-left">
            <Label htmlFor="email" className="text-xs font-normal text-[#84818A]">
              Email address
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="xyz@gmail.com"
              autoComplete="username"
              disabled={isSubmitting}
              className="h-11 rounded-lg border-neutral-200 bg-white px-3.5 text-sm text-[#18181B] placeholder:text-neutral-400 focus-visible:border-[#5B2D91] focus-visible:ring-1 focus-visible:ring-[#5B2D91]"
              {...form.register("email")}
            />
            {errors.email?.message && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          {/* Password Field */}
          <div className="space-y-1.5 text-left">
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                autoComplete="current-password"
                disabled={isSubmitting}
                className="h-11 rounded-lg border-neutral-200 bg-white pr-10 pl-3.5 text-sm text-[#18181B] placeholder:text-neutral-400 focus-visible:border-[#5B2D91] focus-visible:ring-1 focus-visible:ring-[#5B2D91]"
                {...form.register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 transition-colors"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <HiEyeSlash className="size-5" /> : <HiEye className="size-5" />}
              </button>
            </div>
            {errors.password?.message && (
              <p className="text-xs text-destructive">{errors.password.message}</p>
            )}

            {/* Right-aligned Forgot password */}
            <div className="flex justify-end pt-0.5">
              <button
                type="button"
                onClick={() => comingSoon("Password reset")}
                className="text-xs text-[#84818A] hover:text-[#5B2D91] hover:underline"
              >
                Forgot password?
              </button>
            </div>
          </div>

          {/* 4. Purple Sign In Button */}
          <Button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 h-11 w-full rounded-lg bg-[#5B2D91] text-sm font-medium text-white shadow-none transition-colors hover:bg-[#4C237C]"
          >
            {isSubmitting && <Spinner className="mr-2 size-4" />}
            Sign In
          </Button>
        </form>

        {/* 5. New user? Create an account */}
        <p className="pt-2 text-center text-xs text-neutral-700">
          New user?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#5B2D91] hover:underline"
          >
            Create an account
          </Link>
        </p>

        {/* 6. Legal disclaimer */}
        <p className="pt-1 text-center text-[11px] leading-relaxed text-[#84818A]">
          By continuing you agree to the Techlearns{" "}
          <Link href="/privacy" className="underline hover:text-neutral-800">
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link href="/terms" className="underline hover:text-neutral-800">
            Terms of Service
          </Link>
          .
        </p>
      </CardContent>
    </Card>
  );
}
