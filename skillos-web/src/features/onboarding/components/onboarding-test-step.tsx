"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Cpu,
  Loader2,
  TrendingUp,
  X,
} from "lucide-react";
import { FluidArrowLeft, FluidArrowRight } from "@/utils/fluid_arrow";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { completeOnboarding } from "@/services/app-onboarding-api";

interface OnboardingTestStepProps {
  onTakeTest?: () => void;
  onSkip?: () => void;
  onBack?: () => void;
}

const ASSESSMENT_QUESTIONS = [
  {
    id: "experience",
    question: "1. What is your current programming proficiency?",
    options: [
      "Beginner (Learning syntax, basic loops, and problem solving)",
      "Intermediate (Comfortable with OOP, basic DSA, and building apps)",
      "Advanced (Experienced in system design, complex DSA, and production code)",
    ],
  },
  {
    id: "commitment",
    question: "2. How much time can you dedicate per week?",
    options: [
      "4-8 Hours / week (Flexible pacing alongside college or work)",
      "10-16 Hours / week (Consistent daily practice and project building)",
      "20+ Hours / week (Intensive career switch or placement preparation)",
    ],
  },
  {
    id: "milestone",
    question: "3. What is your primary milestone over the next 6 months?",
    options: [
      "Crack Campus / Off-Campus Software Engineering Placements",
      "Transition from Core / Service Companies into a High-Growth SDE Role",
      "Build Production-Grade Full-Stack Projects and Master Core CS",
    ],
  },
];

export function OnboardingTestStep({
  onTakeTest,
  onSkip,
  onBack,
}: OnboardingTestStepProps) {
  const router = useRouter();

  const [isDiagnosticOpen, setIsDiagnosticOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({
    experience: ASSESSMENT_QUESTIONS[0].options[0],
    commitment: ASSESSMENT_QUESTIONS[1].options[1],
    milestone: ASSESSMENT_QUESTIONS[2].options[0],
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleBack = () => {
    if (isDiagnosticOpen) {
      setIsDiagnosticOpen(false);
      return;
    }
    if (onBack) {
      onBack();
    } else {
      router.push("/onboarding?step=skills");
    }
  };

  const handleCompleteAssessment = async () => {
    setIsSubmitting(true);
    try {
      await completeOnboarding({ assessmentStatus: "completed" });
      toast.success("Onboarding completed! Curating your personalized learning roadmap...");
      if (onTakeTest) {
        onTakeTest();
      } else {
        router.push("/students/dashboard");
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to record onboarding completion. Please retry.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = async () => {
    setIsSubmitting(true);
    try {
      await completeOnboarding({ assessmentStatus: "skipped" });
      if (onSkip) {
        onSkip();
      } else {
        router.push("/students/dashboard");
      }
    } catch (e: unknown) {
      const msg =
        e instanceof Error
          ? e.message
          : "Failed to record skipped assessment status. Please retry.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Diagnostic Assessment Modal
  if (isDiagnosticOpen) {
    return (
      <div className="relative mx-auto flex w-full max-w-[800px] min-w-0 flex-col rounded-3xl border border-slate-100 bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] animate-in fade-in-50 duration-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#0C1017]">
              Quick Diagnostic Assessment
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Calibrate your baseline to customize your learning path.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsDiagnosticOpen(false)}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-5">
          {ASSESSMENT_QUESTIONS.map((q) => (
            <div key={q.id} className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-800 sm:text-sm">
                {q.question}
              </h3>
              <div className="flex flex-col gap-2">
                {q.options.map((opt) => {
                  const isSelected = answers[q.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      className={cn(
                        "flex items-center justify-between rounded-xl p-3 text-left text-xs transition-all duration-200 cursor-pointer active:scale-98",
                        isSelected
                          ? "border border-[#B6C2F7] bg-[#E2E8FC] font-medium text-[#3B4DD5] shadow-xs"
                          : "border border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/80"
                      )}
                    >
                      <span>{opt}</span>
                      {isSelected && (
                        <CheckCircle2 className="size-4 shrink-0 text-[#3B4DD5]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-7 flex items-center justify-between border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={() => setIsDiagnosticOpen(false)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Back
          </button>

          <button
            type="button"
            onClick={handleCompleteAssessment}
            disabled={isSubmitting}
            className="group flex items-center gap-2 rounded-lg bg-[#2546D5] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(37,70,213,0.4)] transition-all duration-200 hover:bg-[#1E3ABF] active:scale-[0.99] cursor-pointer disabled:opacity-60"
          >
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin text-white" />
            ) : (
              <>
                <span>Complete Assessment & View Roadmap</span>
                <FluidArrowRight
                  size={16}
                  strokeWidth={2.5}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  // Main Step 3 Card
  return (
    <div className="relative mx-auto flex w-full max-w-[1060px] min-w-0 flex-col rounded-3xl border border-slate-100 bg-white p-6 sm:p-8 lg:py-8 lg:px-9 shadow-[0_8px_30px_rgb(0,0,0,0.04)] animate-in fade-in-50 duration-200">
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
          <div className="mt-6 flex items-center gap-3 w-full">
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
              onClick={() => setIsDiagnosticOpen(true)}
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
            <img
              src="/onboarding/test-ready-illustration.svg"
              alt="Adaptive Assessment Illustration"
              className="h-auto max-h-[300px] sm:max-h-[320px] lg:max-h-[330px] w-full max-w-[440px] object-contain drop-shadow-sm transition-transform duration-300 hover:scale-[1.01]"
            />
          </div>

          <div className="mt-3.5 flex items-center justify-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3.5 py-1.5 text-xs text-slate-600 shadow-2xs">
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
