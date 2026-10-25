import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/features/auth/components/auth-layout";
import { SignInCard } from "@/features/auth/components/signin-card";
import { SignInSkeleton } from "@/features/auth/components/signin-skeleton";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to SkillOS to continue your pathway, practice, labs and assessments.",
  alternates: { canonical: "/signin" },
  robots: { index: false, follow: true },
  openGraph: {
    url: "/signin",
    title: "Sign in to SkillOS",
    description:
      "Continue your pathway, practice, labs and assessments.",
  },
  twitter: {
    title: "Sign in to SkillOS",
    description:
      "Continue your pathway, practice, labs and assessments.",
  },
};

export default function SignInPage() {
  return (
    <AuthLayout>
      <Suspense fallback={<SignInSkeleton />}>
        <SignInCard />
      </Suspense>
    </AuthLayout>
  );
}
