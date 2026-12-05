"use client";

import { TechlearnsLogo } from "@/components/brand/techlearns-logo";
import { Check, HelpCircle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export interface StepperStep {
  id: number;
  label: string;
  shortLabel: string;
  status: "completed" | "current" | "upcoming";
}

interface OnboardingStepperProps {
  currentStep?: number;
  hideStepper?: boolean;
  onHelpClick?: () => void;
}

export function OnboardingStepper({
  currentStep = 1,
  hideStepper = false,
  onHelpClick,
}: OnboardingStepperProps) {
  const steps: StepperStep[] = [
    {
      id: 1,
      label: "Education Details",
      shortLabel: "Education",
      status: currentStep > 1 ? "completed" : currentStep === 1 ? "current" : "upcoming",
    },
    {
      id: 2,
      label: "Learning language and Role",
      shortLabel: "Skills & Role",
      status: currentStep > 2 ? "completed" : currentStep === 2 ? "current" : "upcoming",
    },
    {
      id: 3,
      label: "You’re ready",
      shortLabel: "Ready",
      status: currentStep >= 3 ? (currentStep === 3 ? "current" : "completed") : "upcoming",
    },
  ];

  const handleHelp = () => {
    if (onHelpClick) {
      onHelpClick();
    } else {
      toast.info("Help will be available soon");
    }
  };

  return (
    <header className="w-full shrink-0 border-b border-indigo-100/70 bg-white/80 px-3 py-2.5 sm:px-6 lg:px-8 sm:py-3.5 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1040px] xl:max-w-[1120px] 2xl:max-w-[1180px] flex-wrap items-center justify-between gap-x-3 gap-y-2.5 min-w-0">
        {/* Brand Logo on Left */}
        <div className="flex shrink-0 items-center">
          <TechlearnsLogo alt="SkillOS Techlearns" className="h-8 sm:h-10" />
        </div>

        {/* Need Help Button on Right (second in DOM on mobile so it stays on top row, third on md+) */}
        <div className="shrink-0 md:order-3">
          <button
            type="button"
            onClick={handleHelp}
            className="group flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/90 px-3 py-1.5 sm:px-4 sm:py-2 text-xs font-medium text-slate-600 shadow-xs backdrop-blur-xs transition hover:border-indigo-300 hover:bg-slate-50 hover:text-indigo-600 cursor-pointer active:scale-95"
          >
            <HelpCircle className="size-3.5 text-slate-400 transition-colors group-hover:text-indigo-600" />
            <span>Need help?</span>
          </button>
        </div>

        {/* Steps List Centered (wraps to full-width second row on mobile, centered on md+) */}
        {!hideStepper && (
          <nav
            aria-label="Progress"
            className="order-3 md:order-2 flex w-full md:w-auto md:flex-1 items-center justify-center overflow-x-auto scrollbar-none py-0.5 min-w-0"
          >
            <ol className="flex items-center gap-1.5 sm:gap-4 lg:gap-6">
              {steps.map((step, idx) => {
                const isLast = idx === steps.length - 1;
                const isCompleted = step.status === "completed";
                const isCurrent = step.status === "current";

                return (
                  <li key={step.id} className="flex items-center gap-1.5 sm:gap-3 lg:gap-5">
                    <div className="flex items-center gap-1.5 sm:gap-2.5">
                      {/* Step Icon Badge */}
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
                          "whitespace-nowrap text-[11px] transition-colors sm:text-xs md:text-sm",
                          isCompleted && "font-medium text-[#2034AC]",
                          isCurrent && "font-semibold text-[#F66E18]",
                          !isCompleted && !isCurrent && "font-normal text-slate-400"
                        )}
                      >
                        <span className="sm:hidden">{step.shortLabel}</span>
                        <span className="hidden sm:inline">{step.label}</span>
                      </span>
                    </div>

                    {/* Connecting Line */}
                    {!isLast && (
                      <div
                        aria-hidden="true"
                        className={cn(
                          "h-[1.5px] w-4 shrink-0 rounded-full sm:w-8 lg:w-14 transition-colors duration-300",
                          isCompleted ? "bg-[#3148D5]" : "bg-slate-200"
                        )}
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}
      </div>
    </header>
  );
}
