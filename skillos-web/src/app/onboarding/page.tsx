import type { Metadata } from "next";
import { Suspense } from "react";
import { OnboardingContainer } from "@/features/onboarding/components/onboarding-container";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Onboarding | SkillOS",
  description:
    "Personalize your engineering learning journey with SkillOS by sharing your background, skills, and target role.",
};

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-[#F7F9FE]">
          <div className="size-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        </div>
      }
    >
      <OnboardingContainer />
    </Suspense>
  );
}
