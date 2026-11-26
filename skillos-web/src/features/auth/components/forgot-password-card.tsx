"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { SIGN_IN_PATH } from "@/lib/routes";
import { ForgotPasswordForm } from "./forgot-password-form";

export interface ForgotPasswordCardProps {
  initialEmail?: string;
  onBackToSignIn?: () => void;
  onNavigateToCreatePassword?: (email: string, token?: string, code?: string) => void;
}

/**
 * Dedicated card component for the forgot password flow.
 * Matches design aesthetics of AuthCard:
 * - max-w-[430px] rounded-[24px] border border-neutral-200/80 bg-white
 * - Navigates to /create-password upon OTP verification
 * - Navigates back to /auth?mode=signin on back navigation
 */
export function ForgotPasswordCard({
  initialEmail,
  onBackToSignIn,
  onNavigateToCreatePassword,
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

  const handleNavigateToCreatePassword = (email: string, token?: string, code?: string) => {
    if (onNavigateToCreatePassword) {
      onNavigateToCreatePassword(email, token, code);
    } else {
      const params = new URLSearchParams({ email });
      if (token) params.set("token", token);
      if (code) params.set("code", code);
      router.push(`/create-password?${params.toString()}`);
    }
  };

  return (
    <Card
      suppressHydrationWarning
      className="w-full max-w-[430px] rounded-[24px] border border-neutral-200/80 bg-white p-5 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.04)] transition-all duration-200"
    >
      <CardContent className="space-y-4 p-0">
        <ForgotPasswordForm
          initialEmail={effectiveEmail}
          onBackToSignIn={handleBack}
          onNavigateToCreatePassword={handleNavigateToCreatePassword}
        />

        {/* Legal disclaimer */}
        <p className="pt-0.5 text-center text-xs leading-relaxed text-[#84818A]">
          By continuing you agree to the SkillOS{" "}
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
