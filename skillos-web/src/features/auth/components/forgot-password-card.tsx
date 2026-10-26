"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { FORGOT_PASSWORD_PATH, SIGN_IN_PATH } from "@/lib/routes";
import { ForgotPasswordForm } from "./forgot-password-form";

export interface ForgotPasswordCardProps {
  initialStep?: "request" | "reset";
  initialEmail?: string;
  onStepChange?: (step: "request" | "reset") => void;
  onBackToSignIn?: () => void;
  onNavigateToCreatePassword?: (email: string) => void;
  onChangeEmail?: () => void;
}

/**
 * Dedicated card component for the forgot password and create password flows.
 * Matches design aesthetics of AuthCard:
 * - max-w-[430px] rounded-[28px] border border-neutral-100 bg-white
 * - Navigates between /forget-password and /create-password
 * - Navigates back to /auth?mode=signin on back or completion
 */
export function ForgotPasswordCard({
  initialStep = "request",
  initialEmail,
  onStepChange,
  onBackToSignIn,
  onNavigateToCreatePassword,
  onChangeEmail,
}: ForgotPasswordCardProps = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Read email from search query if not directly supplied
  const effectiveEmail = initialEmail ?? searchParams.get("email") ?? "";

  const handleBack = () => {
    if (onBackToSignIn) {
      onBackToSignIn();
    } else {
      router.push(SIGN_IN_PATH);
    }
  };

  const handleNavigateToCreatePassword = (email: string) => {
    if (onNavigateToCreatePassword) {
      onNavigateToCreatePassword(email);
    } else {
      router.push(`/create-password?email=${encodeURIComponent(email)}`);
    }
  };

  const handleChangeEmail = () => {
    if (onChangeEmail) {
      onChangeEmail();
    } else {
      router.push(FORGOT_PASSWORD_PATH);
    }
  };

  return (
    <Card
      suppressHydrationWarning
      className="w-full max-w-[430px] rounded-[28px] border border-neutral-100 bg-white p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] sm:p-8"
    >
      <CardContent className="space-y-4 p-0">
        <ForgotPasswordForm
          initialStep={initialStep}
          initialEmail={effectiveEmail}
          onStepChange={onStepChange}
          onBackToSignIn={handleBack}
          onNavigateToCreatePassword={handleNavigateToCreatePassword}
          onChangeEmail={handleChangeEmail}
          onSuccessReset={() => router.push(SIGN_IN_PATH)}
        />

        {/* Legal disclaimer */}
        <p className="pt-0.5 text-center text-[11px] leading-relaxed text-[#84818A]">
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
