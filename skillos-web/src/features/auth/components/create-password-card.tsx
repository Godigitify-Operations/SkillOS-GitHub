"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { FORGOT_PASSWORD_PATH, SIGN_IN_PATH } from "@/lib/routes";
import { CreatePasswordForm } from "./create-password-form";

export interface CreatePasswordCardProps {
  onBackToSignIn?: () => void;
  onSuccess?: () => void;
}

/**
 * Dedicated Card component for /create-password route.
 * Matches Figma visual specifications (Node #1:1849):
 * - Dimensions: max-w-[430px] rounded-[28px] border border-neutral-100 bg-white
 * - Centered title & description
 * - Two password fields: "Create new password" & "Confirm new password"
 * - Action button: "Change Password"
 */
export function CreatePasswordCard({
  onBackToSignIn,
  onSuccess,
}: CreatePasswordCardProps = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const email = searchParams.get("email") ?? "";
  const token = searchParams.get("token") ?? undefined;
  const code = searchParams.get("code") ?? undefined;

  // If a user lands on /create-password directly without a verification token or code,
  // redirect them to /forgot-password to request their verification code first.
  useEffect(() => {
    if (!token && !code) {
      const redirectUrl = email
        ? `${FORGOT_PASSWORD_PATH}?email=${encodeURIComponent(email)}`
        : FORGOT_PASSWORD_PATH;
      router.replace(redirectUrl);
    }
  }, [token, code, email, router]);

  const handleBackToSignIn = () => {
    if (onBackToSignIn) {
      onBackToSignIn();
    } else {
      router.push(SIGN_IN_PATH);
    }
  };

  const handleSuccess = () => {
    if (onSuccess) {
      onSuccess();
    } else {
      router.push(SIGN_IN_PATH);
    }
  };

  return (
    <Card
      suppressHydrationWarning
      className="w-full max-w-[430px] rounded-[24px] border border-neutral-200/80 bg-white p-5 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.04)] transition-all duration-200"
    >
      <CardContent className="space-y-4 p-0">
        <CreatePasswordForm
          initialEmail={email}
          initialToken={token}
          initialCode={code}
          onBackToSignIn={handleBackToSignIn}
          onSuccess={handleSuccess}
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
