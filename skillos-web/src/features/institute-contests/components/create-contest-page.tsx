"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FluidArrowLeft, FluidArrowRight } from "@/components/ui/fluid-arrow";
import { INSTITUTE_CONTESTS_PATH, instituteContestMonitorPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { createInstituteContestEntry, useInstituteContests } from "../hooks/use-institute-contests";
import type { ContestStatus, RuntimeLanguageOption } from "../types/contest";
import {
  type ContestWizardState,
  createInitialWizardState,
  WIZARD_COHORTS,
} from "./wizard/contest-wizard-types";
import { Step1BasicInfo } from "./wizard/step-1-basic-info";
import { Step2Schedule } from "./wizard/step-2-schedule";
import { Step3Challenges } from "./wizard/step-3-challenges";
import { Step4Scoring } from "./wizard/step-4-scoring";
import { Step5Review } from "./wizard/step-5-review";

const WIZARD_STEPS = [
  {
    step: 1,
    pill: "STEP 1 OF 5 • BASIC SETUP",
    label: "Basic Info",
    title: "Contest Details & Audience",
    subtitle: "Define the contest identity and choose who can participate.",
    nextLabel: "Continue to Schedule",
  },
  {
    step: 2,
    pill: "STEP 2 OF 5 • SCHEDULE SETUP",
    label: "Schedule",
    title: "Time Window & Duration",
    subtitle: "Configure session availability windows and absolute time limits.",
    nextLabel: "Continue to Challenge Builder",
  },
  {
    step: 3,
    pill: "STEP 3 OF 5 • CHALLENGES SETUP",
    label: "Challenges",
    title: "Problem Set & Challenges",
    subtitle: "Assemble coding problems, specify point distributions, and configure test cases.",
    nextLabel: "Continue to Scoring",
  },
  {
    step: 4,
    pill: "STEP 4 OF 5 • SCORING SETUP",
    label: "Scoring",
    title: "Scoring, Leaderboard & Rewards",
    subtitle: "Configure ranking rules, leaderboard visibility, and automated certifications.",
    nextLabel: "Continue to Review & Launch",
  },
  {
    step: 5,
    pill: "STEP 5 OF 5 • REVIEW & LAUNCH",
    label: "Review & Launch",
    title: "Review & Launch Contest",
    subtitle: "Verify every configured stage before publishing to your target cohorts.",
    nextLabel: "Publish & Launch Contest",
  },
] as const;

function slugifyTitle(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function CreateContestPage() {
  const router = useRouter();
  const existingContests = useInstituteContests();

  const [currentStep, setCurrentStep] = useState(1);
  const [state, setState] = useState<ContestWizardState>(() =>
    createInitialWizardState(existingContests.length + 1),
  );

  const patchState = (patch: Partial<ContestWizardState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  };

  const stepMeta = WIZARD_STEPS[currentStep - 1];

  const validateCurrentStep = (): boolean => {
    if (currentStep === 1) {
      if (!state.title.trim()) {
        toast.error("Please enter a Contest Title.");
        return false;
      }
      if (!state.guidelines.trim()) {
        toast.error("Please enter Participant Guidelines.");
        return false;
      }
      if (state.selectedCohortIds.length === 0) {
        toast.error("Select at least one target student cohort.");
        return false;
      }
    }
    if (currentStep === 2 && state.languages.length === 0) {
      toast.error("Enable at least one programming language.");
      return false;
    }
    if (currentStep === 3 && state.problems.length === 0) {
      toast.error("Add at least one coding problem to continue.");
      return false;
    }
    return true;
  };

  const handleBack = () => {
    if (currentStep === 1) {
      router.push(INSTITUTE_CONTESTS_PATH);
      return;
    }
    setCurrentStep((s) => Math.max(1, s - 1));
  };

  const handleNextOrPublish = () => {
    if (!validateCurrentStep()) return;
    if (currentStep < 5) {
      setCurrentStep((s) => s + 1);
      return;
    }
    saveContest("upcoming");
  };

  const saveContest = (targetStatus: ContestStatus) => {
    if (!state.title.trim()) {
      toast.error("Please enter a Contest Title.");
      setCurrentStep(1);
      return;
    }

    const selectedCohorts = WIZARD_COHORTS.filter((c) =>
      state.selectedCohortIds.includes(c.id),
    );
    const totalEnrolled = selectedCohorts.reduce((sum, c) => sum + c.enrolled, 0) || 160;
    const totalPoints = state.problems.reduce((sum, p) => sum + p.points, 0);

    const baseSlug = slugifyTitle(state.title) || `contest-${Date.now()}`;
    const uniqueSlug = existingContests.some((c) => c.slug === baseSlug)
      ? `${baseSlug}-${Date.now().toString().slice(-4)}`
      : baseSlug;

    const proctoringTags = [
      state.fullScreenEnforcement ? "Fullscreen Lock" : null,
      state.tabSwitchMonitor ? "Tab Monitor" : null,
      state.aiPlagiarismScan ? "AST Scan" : null,
    ].filter(Boolean);

    const mappedLanguages: RuntimeLanguageOption[] = state.languages.map((lang) =>
      lang === "javascript" ? "typescript" : lang,
    );

    const formattedStart = state.startDateTime
      ? new Date(state.startDateTime).toLocaleString("en-IN", {
          month: "short",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "Scheduled";

    createInstituteContestEntry({
      id: `con-${Date.now()}`,
      slug: uniqueSlug,
      code: state.contestCode,
      title: state.title.trim(),
      category: state.category,
      categoryLabel: state.competencyTier,
      cohortName: selectedCohorts.map((c) => c.name).join(" • ") || "All Cohorts",
      batchDetail: `${selectedCohorts.length} Cohorts`,
      enrolledCount: totalEnrolled,
      activeCount: 0,
      problemsCount: state.problems.length,
      totalPoints,
      durationMinutes: state.durationMinutes,
      scheduleSummary: targetStatus === "draft" ? "Not Scheduled (Draft)" : `${formattedStart} IST`,
      startIso: new Date(state.startDateTime || Date.now()).toISOString(),
      status: targetStatus,
      proctoringPreset:
        proctoringTags.length > 0 ? proctoringTags.join(" + ") : "Standard Proctoring",
      integrityPercent: null,
      flaggedCount: 0,
      submissionsCount: 0,
      acceptanceRate: 0,
      scoringModel: state.scoringModel,
      languages: mappedLanguages,
      virtualReplay: true,
      freezeLeaderboardMinutes: state.freezeLeaderboard ? 20 : 0,
      tabSwitchLimit: state.tabSwitchMonitor ? 3 : 0,
      disableClipboard: state.clipboardLock,
      winnowingScan: state.aiPlagiarismScan,
      linkedCourseLabel: state.courseName,
      problems: state.problems,
    });

    toast.success(
      targetStatus === "draft"
        ? `Saved "${state.title.trim()}" as Draft.`
        : `Published "${state.title.trim()}"!`,
    );

    router.push(
      targetStatus === "draft" ? INSTITUTE_CONTESTS_PATH : instituteContestMonitorPath(uniqueSlug),
    );
  };

  const completedSteps = WIZARD_STEPS.filter((item) => item.step <= currentStep);
  const upcomingSteps = WIZARD_STEPS.filter((item) => item.step > currentStep);

  return (
    <div className="flex flex-col gap-5 pt-2 pb-4">
      {/* Step Pill & Title */}
      <div>
        <span className="inline-flex h-[30px] items-center rounded-[27px] bg-[#DFE4FC] px-4 text-[11px] font-bold uppercase tracking-wider text-[#3445CA]">
          {stepMeta.pill}
        </span>
        <h1 className="mt-3 text-[26px] font-bold leading-tight tracking-tight text-[#16163A] sm:text-[30px]">
          {stepMeta.title}
        </h1>
        <p className="mt-1.5 text-[15px] text-[#5B5F7A]">{stepMeta.subtitle}</p>
      </div>

      {/* 5-Step Stepper: single-row scrollable strip on mobile, Figma split track on md+ */}
      <nav aria-label="Contest creation steps">
        <div className="flex items-center gap-1.5 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-[0px_2px_10px_0px_rgba(77,51,204,0.06)] md:hidden">
          {WIZARD_STEPS.map((item) => {
            const isCurrent = item.step === currentStep;
            const isCompleted = item.step < currentStep;
            const isUpcoming = item.step > currentStep;
            return (
              <button
                key={item.step}
                type="button"
                disabled={isCurrent || isUpcoming}
                onClick={() => {
                  if (isCompleted) setCurrentStep(item.step);
                }}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold transition-colors",
                  isCurrent && "bg-[#EEF2FF] font-bold text-[#3447CB]",
                  isCompleted && "cursor-pointer text-[#087F69] hover:bg-emerald-50/70",
                  isUpcoming && "cursor-not-allowed text-[#6B6F8D]/80",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                    isCurrent && "bg-[#3345CA] text-white",
                    isCompleted && "bg-[#087F69] text-white",
                    isUpcoming && "bg-[#ECF1FE] text-[#6B6F8D]/80",
                  )}
                >
                  {item.step}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="hidden md:flex md:flex-row md:items-center md:gap-4">
          <div
            style={{ flexGrow: completedSteps.length, flexBasis: 0 }}
            className="flex flex-wrap items-center justify-around gap-2 rounded-full bg-white px-4 py-1.5 shadow-[0px_2px_10px_0px_rgba(77,51,204,0.06)]"
          >
            {completedSteps.map((item) => {
              const isCurrent = item.step === currentStep;
              return (
                <button
                  key={item.step}
                  type="button"
                  disabled={isCurrent}
                  onClick={() => {
                    if (!isCurrent) setCurrentStep(item.step);
                  }}
                  className={cn(
                    "inline-flex h-[38px] items-center gap-2.5 rounded-full px-2.5 text-[14px] font-bold transition-colors",
                    isCurrent ? "cursor-default" : "cursor-pointer hover:bg-slate-50",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-[30px] shrink-0 items-center justify-center rounded-full text-[13px] font-bold text-white",
                      isCurrent ? "bg-[#3345CA]" : "bg-[#087F69]",
                    )}
                  >
                    {item.step}
                  </span>
                  <span className={cn(isCurrent ? "text-[#3447CB]" : "text-[#087F69]")}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          {upcomingSteps.length > 0 && (
            <div
              style={{ flexGrow: upcomingSteps.length, flexBasis: 0 }}
              className="flex flex-wrap items-center justify-around gap-2 rounded-full bg-white px-4 py-1.5 shadow-[0px_2px_10px_0px_rgba(77,51,204,0.05)]"
            >
              {upcomingSteps.map((item) => (
                <div
                  key={item.step}
                  aria-disabled="true"
                  title="Complete current step to unlock"
                  className="inline-flex h-[38px] cursor-not-allowed select-none items-center gap-2.5 rounded-full px-2.5 text-[14px] font-medium text-[#6B6F8D]/80"
                >
                  <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-[#ECF1FE] text-[13px] font-bold text-[#6B6F8D]/80">
                    {item.step}
                  </span>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </nav>

      {/* Active Step Body */}
      {currentStep === 1 && <Step1BasicInfo state={state} onChange={patchState} />}
      {currentStep === 2 && <Step2Schedule state={state} onChange={patchState} />}
      {currentStep === 3 && <Step3Challenges state={state} onChange={patchState} />}
      {currentStep === 4 && <Step4Scoring state={state} onChange={patchState} />}
      {currentStep === 5 && <Step5Review state={state} onJumpToStep={setCurrentStep} />}

      {/* Bottom Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#EDEBF8] bg-white px-4 py-3.5 shadow-[0px_-3px_12px_0px_rgba(77,51,204,0.06)] sm:px-6 sm:py-4">
        <Button
          type="button"
          variant="ghost"
          onClick={handleBack}
          className="h-10 gap-1.5 rounded-lg px-3 text-sm font-semibold text-[#16163A] cursor-pointer"
        >
          <FluidArrowLeft size={16} strokeWidth={2.2} />
          Back
        </Button>

        <div className="flex w-full flex-col-reverse gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => saveContest("draft")}
            className="h-11 w-full rounded-lg border-[#D2D2D2] px-4 text-sm font-semibold text-[#16163A] cursor-pointer sm:w-auto sm:px-6"
          >
            Save Draft
          </Button>
          <Button
            type="button"
            onClick={handleNextOrPublish}
            className="h-11 w-full gap-2 rounded-lg bg-[#374ACB] px-4 text-sm font-semibold text-white shadow-xs hover:bg-[#2838A6] cursor-pointer sm:w-auto sm:px-6"
          >
            <span>{stepMeta.nextLabel}</span>
            <FluidArrowRight size={16} strokeWidth={2.2} />
          </Button>
        </div>
      </div>
    </div>
  );
}
