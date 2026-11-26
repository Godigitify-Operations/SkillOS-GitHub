import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthContainer } from "@/features/auth/components/auth-container";
import { AuthLayout } from "@/features/auth/components/auth-layout";
import { SignInSkeleton } from "@/features/auth/components/signin-skeleton";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Authentication | SkillOS",
  description:
    "Sign in, create your account, or recover your password on SkillOS.",
  alternates: { canonical: "/auth" },
  robots: { index: false, follow: true },
  openGraph: {
    url: "/auth",
    title: "Authentication | SkillOS",
    description: "Sign in, create your account, or recover your password.",
  },
  twitter: {
    title: "Authentication | SkillOS",
    description: "Sign in, create your account, or recover your password.",
  },
};

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <AuthLayout>
          <SignInSkeleton />
        </AuthLayout>
      }
    >
      <AuthContainer />
    </Suspense>
  );
}
