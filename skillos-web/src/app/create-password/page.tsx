import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/features/auth/components/auth-layout";
import { CreatePasswordCard } from "@/features/auth/components/create-password-card";
import { SignInSkeleton } from "@/features/auth/components/signin-skeleton";

export const metadata: Metadata = {
  title: "Create new password",
  description:
    "Set your new SkillOS account password. Please create a new password that you don't use on any other site.",
  alternates: { canonical: "/create-password" },
  robots: { index: false, follow: true },
  openGraph: {
    url: "/create-password",
    title: "Create new password",
    description: "Set your new SkillOS account password.",
  },
  twitter: {
    title: "Create new password",
    description: "Set your new SkillOS account password.",
  },
};

export default function CreatePasswordPage() {
  return (
    <AuthLayout heroIllustration="/auth/reset-password-illustration.svg" mode="create-password">
      <Suspense fallback={<SignInSkeleton variant="card" />}>
        <CreatePasswordCard />
      </Suspense>
    </AuthLayout>
  );
}
