"use client";

import Image from "next/image";
import { Check, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StepperStep {
  id: number;
  label: string;
  status: "completed" | "current" | "upcoming";
}

interface OnboardingStepperProps {
  currentStep?: number;
  onHelpClick?: () => void;
}

export function OnboardingStepper({
  currentStep = 1,
  onHelpClick,
}: OnboardingStepperProps) {
  const steps: StepperStep[] = [
    {
      id: 1,
      label: "Education Details",
      status: currentStep > 1 ? "completed" : currentStep === 1 ? "current" : "upcoming",
    },
    {
      id: 2,
      label: "Learning language and Role",
      status: currentStep > 2 ? "completed" : currentStep === 2 ? "current" : "upcoming",
    },
    {
      id: 3,
      label: "You’re ready",
      status: currentStep >= 3 ? (currentStep === 3 ? "current" : "completed") : "upcoming",
    },
  ];

  return (
    <header className="w-full shrink-0 border-b border-indigo-100/70 bg-white/80 px-3 py-2.5 sm:px-8 sm:py-3 backdrop-blur-md overflow-x-hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4 min-w-0">
        {/* Brand Logo on Left */}
        <div className="flex shrink-0 items-center">
          <Image
            src="/brand/techlearns-logo.webp"
            alt="SkillOS Techlearns"
            width={120}
            height={28}
            className="h-5.5 w-auto sm:h-7 object-contain brightness-0 opacity-80 transition-opacity hover:opacity-100"
          />
        </div>

        {/* Steps List Centered */}
        <nav aria-label="Progress" className="flex flex-1 items-center justify-center overflow-x-auto scrollbar-none py-0.5 min-w-0">
          <ol className="flex items-center gap-2 sm:gap-4 lg:gap-6">
            {steps.map((step, idx) => {
              const isLast = idx === steps.length - 1;
              const isCompleted = step.status === "completed";
              const isCurrent = step.status === "current";

              return (
                <li key={step.id} className="flex items-center gap-2 sm:gap-3 lg:gap-5">
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    {/* Step Icon Badge: Reduced circle size (size-4) */}
                    <span
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-full transition-colors",
                        isCompleted && "bg-[#2546D5] text-white",
                        isCurrent && "border-[1.5px] border-[#F66E18] bg-[#FFF7ED] text-[#F66E18]",
                        !isCompleted && !isCurrent && "border border-slate-300 bg-white text-slate-400"
                      )}
                    >
                      <Check
                        className={cn(
                          "size-2 stroke-[3]",
                          isCompleted && "text-white",
                          isCurrent && "text-[#F66E18]",
                          !isCompleted && !isCurrent && "text-slate-400"
                        )}
                      />
                    </span>

                    {/* Step Label */}
                    <span
                      className={cn(
                        "whitespace-nowrap text-xs transition-colors sm:text-sm lg:text-[14px]",
                        isCompleted && "font-medium text-[#2034AC]",
                        isCurrent && "font-semibold text-[#F66E18]",
                        !isCompleted && !isCurrent && "font-normal text-slate-400"
                      )}
                    >
                      {step.label}
                    </span>
                  </div>

                  {/* Connecting Line */}
                  {!isLast && (
                    <div
                      aria-hidden="true"
                      className={cn(
                        "h-[1.5px] w-6 shrink-0 rounded-full sm:w-10 lg:w-14 transition-colors duration-300",
                        isCompleted ? "bg-[#3148D5]" : "bg-slate-200"
                      )}
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Need Help Button on Right */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onHelpClick}
            className="group flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/90 px-3 py-1.5 text-xs font-medium text-slate-600 shadow-xs backdrop-blur-xs transition hover:border-indigo-300 hover:bg-slate-50 hover:text-indigo-600 sm:px-4 sm:py-1.5 sm:text-xs"
          >
            <HelpCircle className="size-3.5 text-slate-400 transition-colors group-hover:text-indigo-600" />
            <span>Need help?</span>
          </button>
        </div>
      </div>
    </header>
  );
}
