"use client";

import { useSearchParams } from "next/navigation";
import { OnboardingStepper } from "./onboarding-stepper";
import { OnboardingEducationStep } from "./onboarding-education-step";
import { OnboardingSkillsStep } from "./onboarding-skills-step";
import { OnboardingTestStep } from "./onboarding-test-step";
import { OnboardingBenefitsFooter } from "./onboarding-benefits-footer";

export function OnboardingContainer() {
  const searchParams = useSearchParams();
  const stepParam = searchParams.get("step")?.toLowerCase();

  const isStepReady =
    stepParam === "ready" ||
    stepParam === "assessment" ||
    stepParam === "test" ||
    stepParam === "3";

  const isStepSkills =
    stepParam === "skills" ||
    stepParam === "role" ||
    stepParam === "language" ||
    stepParam === "2";

  const stepperStep = isStepReady ? 3 : isStepSkills ? 2 : 1;

  return (
    <div className="relative flex min-h-dvh w-full max-w-full flex-col bg-gradient-to-br from-[#F8FAFC] via-[#F4F7FC] to-[#EEF3FA] font-[family-name:var(--font-geist-sans)]">
      {/* Ambient decorative blur glows & subtle dot grid */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 size-80 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 size-80 rounded-full bg-indigo-400/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_70%,transparent_100%)] opacity-40" />
      </div>

      {/* 1. Header: Logo on Left, Stepper in Center, Need help on Right */}
      <OnboardingStepper currentStep={stepperStep} />

      {/* 2. Main Center Content Slot */}
      <main className="z-10 flex flex-1 min-h-0 w-full min-w-0 max-w-full flex-col items-center justify-center overflow-y-auto px-3 sm:px-4 py-2 sm:py-3">
        <div className="flex w-full min-w-0 justify-center">
          {isStepReady ? (
            <OnboardingTestStep />
          ) : isStepSkills ? (
            <OnboardingSkillsStep />
          ) : (
            <OnboardingEducationStep />
          )}
        </div>
      </main>

      {/* 3. Bottom Key Benefits Footer */}
      <OnboardingBenefitsFooter />
    </div>
  );
}
