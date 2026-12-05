"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Cpu,
  Loader2,
  TrendingUp,
} from "lucide-react";
import { FluidArrowLeft, FluidArrowRight } from "@/utils/fluid_arrow";
import { toast } from "sonner";
import { useSaveOnboardingStepMutation } from "../data/queries";
import { DASHBOARD_PATH, onboardingStepPath } from "@/lib/routes";

interface OnboardingTestStepProps {
  onTakeTest?: () => void;
  onSkip?: () => void;
  onBack?: () => void;
}

export function OnboardingTestStep({
  onTakeTest,
  onSkip,
  onBack,
}: OnboardingTestStepProps) {
  const router = useRouter();
  const saveStepMutation = useSaveOnboardingStepMutation();

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.push(onboardingStepPath("skills"));
    }
  };

  const handleTakeTest = () => {
    toast.info("Test Not available yet");
    if (onTakeTest) {
      onTakeTest();
    }
  };

  const handleSkip = async () => {
    setIsSubmitting(true);
    try {
      const result = await saveStepMutation.mutateAsync({ assessmentStatus: "skipped", isComplete: true });
      if (result.isComplete !== true) {
        console.error("Onboarding completion did not persist:", result);
        toast.error("Could not confirm onboarding completion. Please try again.");
        return;
      }
      toast.success("Onboarding complete. You can take the assessment later.");
      if (onSkip) {
        onSkip();
      } else {
        router.replace(DASHBOARD_PATH);
      }
    } catch (e: unknown) {
      const message = e instanceof TypeError
        ? "Could not save your onboarding progress because of a network error. Check your connection and try again."
        : e instanceof Error
          ? e.message
          : "Could not save your onboarding progress. Please try again.";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Main Step 3 Card
  return (
    <div className="relative mx-auto flex w-full max-w-[1060px] min-w-0 flex-col rounded-2xl sm:rounded-3xl border border-slate-100 bg-white p-4 sm:p-8 lg:py-8 lg:px-9 shadow-[0_8px_30px_rgb(0,0,0,0.04)] animate-in fade-in-50 duration-200">
      {/* Top Back Button */}
      <div className="flex w-full mb-3">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:border-slate-300 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
        >
          <FluidArrowLeft className="size-3.5 text-slate-500" />
          <span>Back</span>
        </button>
      </div>

      {/* 2-Column Responsive Showcase Grid */}
      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8 min-w-0">
        {/* Left Column: Heading, Feature Value Props & Action Buttons */}
        <div className="flex flex-col lg:col-span-6 min-w-0">
          <h1 className="text-xl sm:text-2xl lg:text-[27px] font-bold tracking-tight text-[#0C1017] leading-tight">
            Take a quick test to get personalized <br className="hidden sm:inline" />
            course recommendations
          </h1>

          <p className="mt-2.5 text-xs sm:text-[13.5px] text-slate-500 leading-relaxed max-w-[480px]">
            Answer a few questions about your interests, skills, and learning preferences. Our AI will curate the
            optimal learning path for your career goals.
          </p>

          {/* 3 Feature Boxes */}
          <div className="mt-5 flex flex-col gap-3 sm:gap-3.5">
            {/* Feature 1: Adaptive Assessment */}
            <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:p-3.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-blue-100/70 text-[#2546D5]">
                <Clock className="size-4" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs sm:text-[13.5px] font-semibold text-slate-800">
                  5-Minute Adaptive Assessment
                </span>
                <span className="text-xs text-slate-500 mt-0.5">
                  Dynamic questions that adapt to your answers so you finish quickly.
                </span>
              </div>
            </div>

            {/* Feature 2: Skill Benchmarking */}
            <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:p-3.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-indigo-100/70 text-[#4F46E5]">
                <TrendingUp className="size-4" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs sm:text-[13.5px] font-semibold text-slate-800">
                  Role-Aligned Skill Benchmarking
                </span>
                <span className="text-xs text-slate-500 mt-0.5">
                  Pinpoint your strengths and target areas for your tech role.
                </span>
              </div>
            </div>

            {/* Feature 3: Skip Fundamentals */}
            <div className="flex items-start gap-3 rounded-xl border border-amber-100/60 bg-amber-50/40 p-3 sm:p-3.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-100/80 text-amber-700">
                <CheckCircle2 className="size-4" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs sm:text-[13.5px] font-semibold text-slate-800">
                  Skip Fundamental Modules
                </span>
                <span className="text-xs text-slate-500 mt-0.5">
                  Bypass beginner content you already know to start with advanced modules.
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons: Skip and Take Test */}
          <div className="mt-6 flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full">
            <button
              type="button"
              onClick={handleSkip}
              disabled={isSubmitting}
              className="flex h-10.5 items-center justify-center rounded-lg border border-slate-200 bg-white px-5 text-xs sm:text-sm font-medium text-slate-700 shadow-2xs transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.99] cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin text-slate-500" />
              ) : (
                <span>Skip for now</span>
              )}
            </button>

            <button
              type="button"
              onClick={handleTakeTest}
              className="group flex h-10.5 items-center justify-center gap-2 rounded-lg bg-[#2546D5] px-6 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(37,70,213,0.4)] transition-all duration-200 hover:bg-[#1E3ABF] active:scale-[0.99] cursor-pointer"
            >
              <span>Take the Test</span>
              <FluidArrowRight
                size={16}
                strokeWidth={2.5}
                className="transition-transform duration-200 group-hover:translate-x-1"
              />
            </button>
          </div>
        </div>

        {/* Right Column: Floating Badge, Vector Illustration & AI Tag */}
        <div className="flex flex-col items-center justify-center lg:col-span-6 min-w-0">
          <div className="flex w-full items-center justify-center py-2">
            <Image
              src="/onboarding/test-ready-illustration.svg"
              alt="Adaptive Assessment Illustration"
              width={440}
              height={330}
              priority
              className="h-auto max-h-[210px] sm:max-h-[300px] lg:max-h-[330px] w-full max-w-[440px] object-contain drop-shadow-sm transition-transform duration-300 hover:scale-[1.01]"
            />
          </div>

          <div className="mt-3.5 flex items-center justify-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-slate-200/90 bg-white px-3.5 py-1.5 text-[11px] sm:text-xs text-slate-600 shadow-2xs">
              <Cpu className="size-4 text-[#2546D5]" />
              <span className="font-medium text-slate-800">Adaptive AI Engine</span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-500">Real-time questions</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
