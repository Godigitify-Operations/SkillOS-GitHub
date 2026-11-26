import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/features/auth/components/auth-layout";
import { ForgotPasswordCard } from "@/features/auth/components/forgot-password-card";
import { SignInSkeleton } from "@/features/auth/components/signin-skeleton";

export const metadata: Metadata = {
  title: "Forgot password",
  description:
    "Reset your SkillOS account password. Enter your registered email to receive a verification code.",
  alternates: { canonical: "/forget-password" },
  robots: { index: false, follow: true },
  openGraph: {
    url: "/forget-password",
    title: "Forgot password",
    description: "Reset your SkillOS account password.",
  },
  twitter: {
    title: "Forgot password",
    description: "Reset your SkillOS account password.",
  },
};

export default function ForgetPasswordPage() {
  return (
    <AuthLayout heroIllustration="/auth/reset-password-illustration.svg" mode="forgot">
      <Suspense fallback={<SignInSkeleton variant="card" />}>
        <ForgotPasswordCard initialStep="request" />
      </Suspense>
    </AuthLayout>
  );
}
