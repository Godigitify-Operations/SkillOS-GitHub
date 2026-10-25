"use client";

import { useCallback, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { Field, fieldAria } from "@/components/form/field";
import { PasswordInput } from "@/components/form/password-input";
import { HOME_PATH } from "@/lib/routes";
import { appLogin } from "@/services/app-auth-api";
import { getErrorMessage } from "@/services/errors";
import { GoogleAuthMode } from "@/services/google-api";
import { comingSoon } from "../constants";
import { SocialSignIn } from "./social-sign-in";

/**
 * Validation schema for the sign-in form.
 */
const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address")
    .pipe(z.email("Enter a valid email address")),
  password: z.string().min(1, "Enter your password"),
});

type FormValues = z.infer<typeof schema>;

export function SignInForm({
  redirectTo,
  onSuccess,
}: {
  redirectTo?: string;
  onSuccess?: () => void;
} = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: FormValues) {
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

  const [isNavigating, startNavigating] = useTransition();
  const isSubmitting = form.formState.isSubmitting || isNavigating;
  const errors = form.formState.errors;

  const handleGoogleError = useCallback((_code: string, message: string) => setFormError(message), []);

  return (
    <div className="flex flex-col">
      {/* Header matching Figma: "Sign in" + "New user? Create an account" */}
      <div className="mb-6 flex flex-col gap-1">
        <h1 className="text-3xl font-medium tracking-tight text-[#202020]">
          Sign in
        </h1>
        <p className="text-sm text-[#202020]">
          New user?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#5B2D91] hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>

      {/* Google Sign In button + 'or' divider (Figma puts social button first) */}
      <SocialSignIn
        mode={GoogleAuthMode.SignIn}
        next={redirectTo ?? searchParams.get("next") ?? undefined}
        onError={handleGoogleError}
        onSuccess={onSuccess}
        separatorPosition="below"
        className="mb-6"
      />

      {/* Main Email / Password Form */}
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-5"
        noValidate
      >
        {formError && (
          <Alert variant="destructive" className="rounded-lg">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}

        {/* Email Address Field */}
        <Field
          label="Email address"
          htmlFor="email"
          error={errors.email?.message}
          className="flex flex-col gap-1.5 text-[#202020]"
        >
          <Input
            id="email"
            type="email"
            inputMode="email"
            placeholder="xyz@gmail.com"
            autoComplete="username"
            disabled={isSubmitting}
            className="h-12 rounded-lg border-[#DCDBDD] bg-white px-3.5 text-sm text-[#202020] placeholder:text-[#84818A] focus-visible:border-[#5B2D91] focus-visible:ring-1 focus-visible:ring-[#5B2D91]"
            {...fieldAria("email", errors.email?.message)}
            {...form.register("email")}
          />
        </Field>

        {/* Password Field with Forgot Password Link */}
        <div className="flex flex-col gap-1.5">
          <Field
            label="Password"
            htmlFor="password"
            error={errors.password?.message}
            className="flex flex-col gap-1.5 text-[#202020]"
          >
            <PasswordInput
              id="password"
              placeholder="••••••••••••"
              autoComplete="current-password"
              disabled={isSubmitting}
              className="h-12 rounded-lg border-[#DCDBDD] bg-white px-3.5 text-sm text-[#202020] placeholder:text-[#84818A] focus-visible:border-[#5B2D91] focus-visible:ring-1 focus-visible:ring-[#5B2D91]"
              {...fieldAria("password", errors.password?.message)}
              {...form.register("password")}
            />
          </Field>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => comingSoon("Password reset")}
              className="text-xs font-normal text-[#47464A] hover:text-[#5B2D91] hover:underline"
            >
              Forgot password?
            </button>
          </div>
        </div>

        {/* Primary Sign In Button */}
        <Button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 h-12 w-full rounded-lg bg-[#5B2D91] text-base font-medium text-white shadow-sm transition-colors hover:bg-[#4C237C]"
        >
          {isSubmitting && <Spinner className="mr-2" />}
          Sign in
        </Button>
      </form>

      {/* Bottom Legal Disclaimer */}
      <p className="mt-8 text-center text-xs leading-relaxed text-[#84818A]">
        By continuing you agree to the TechLearns{" "}
        <Link href="/privacy" className="underline hover:text-[#202020]">
          Privacy Policy
        </Link>{" "}
        and{" "}
        <Link href="/terms" className="underline hover:text-[#202020]">
          Terms of Service
        </Link>
        .
      </p>
    </div>
  );
}
