"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { FluidArrowLeft, FluidArrowRight } from "@/components/ui/fluid-arrow";
import { ADMIN_CONTESTS_PATH, contestMonitorPath } from "@/lib/routes";
import { useContestsBasePath } from "../hooks/use-contests-base-path";
import { cn } from "@/lib/utils";
import { useInstituteCoursesTable } from "@/features/institute-courses/hooks/use-institute-courses";
import { useInstituteBatches } from "@/features/institute-students/data/queries";
import { getErrorMessage } from "@/services/errors";
import { useContestInstitutions } from "../data/queries";
import {
  useCreateInstituteContestMutation,
  useInstituteContestBySlug,
  useInstituteContests,
  useUpdateInstituteContestMutation,
} from "../hooks/use-institute-contests";
import type { InstituteContest } from "../types/contest";
import {
  contestStep1Schema,
  contestStep2Schema,
  contestStep3Schema,
  contestStep4Schema,
  type CompetencyTier,
  type ContestScope,
  type ContestWizardState,
  createInitialWizardState,
  WIZARD_LANGUAGES,
  type WizardCohortOption,
  type WizardCourseOption,
  type WizardLanguageCard,
  type WizardScoringStyle,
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

function toLocalDateTimeInput(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const VALID_WIZARD_LANG_IDS = new Set<string>(WIZARD_LANGUAGES.map((l) => l.id));

function mapContestToWizardState(contest: InstituteContest): ContestWizardState {
  const mappedLanguages = contest.languages
    .filter((lang): lang is WizardLanguageCard["id"] => VALID_WIZARD_LANG_IDS.has(lang));

  const tier: CompetencyTier =
    contest.competencyTier === "Beginner" || contest.competencyTier === "Advanced"
      ? contest.competencyTier
      : "Intermediate";

  const scope: ContestScope = contest.scope === "public" ? "public" : "private";
  const scoringStyle: WizardScoringStyle =
    contest.scoringStyle === "accuracy" || contest.scoringStyle === "passfail"
      ? contest.scoringStyle
      : "icpc";

  return {
    title: contest.title,
    guidelines: contest.guidelines ?? "",
    environments: contest.environments ?? [],
    programmeCourseId: contest.programmeCourseId ?? null,
    courseName: contest.linkedCourseLabel ?? "",
    domains: contest.domains ?? [],
    competencyTier: tier,
    seriesName: contest.seriesName ?? "",
    contestSubtitle: contest.subtitle ?? "",
    scope,
    universityId: contest.universityId ?? null,
    selectedCohortIds: (contest.cohorts ?? []).map((c) => c.id),
    category: contest.category,
    startDateTime: toLocalDateTimeInput(contest.startIso),
    endDateTime: toLocalDateTimeInput(contest.endIso),
    flexibleStartWindow: Boolean(contest.flexibleStartWindow),
    durationMinutes: contest.durationMinutes,
    sessionType: contest.sessionType || "timed",
    gracePeriodEnabled: Boolean(contest.gracePeriodEnabled),
    languages: mappedLanguages.length > 0 ? mappedLanguages : ["python", "cpp", "java"],
    fullScreenEnforcement: Boolean(contest.fullScreenEnforcement),
    tabSwitchMonitor: contest.tabSwitchLimit > 0,
    aiPlagiarismScan: Boolean(contest.winnowingScan),
    clipboardLock: Boolean(contest.disableClipboard),
    problems: contest.problems.map((p) => ({
      ...p,
      testCases: p.testCases ?? [],
    })),
    partialCreditEvaluation: Boolean(contest.partialCreditEvaluation),
    scoringStyle,
    scoringModel: contest.scoringModel,
    realTimeLeaderboard: contest.realTimeLeaderboard ?? true,
    freezeLeaderboard: contest.freezeLeaderboardMinutes > 0,
    anonymousHandles: Boolean(contest.anonymousHandles),
    autoIssueCertificate: Boolean(contest.autoIssueCertificate),
    completionBenchmark: contest.completionBenchmark ?? 60,
    contestCode: contest.code,
  };
}

export function CreateContestPage({
  editSlug,
  editContestId,
}: {
  editSlug?: string;
  editContestId?: string;
} = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const templateParam = searchParams.get("template");
  const contestsBasePath = useContestsBasePath();
  const isAdminConsole = contestsBasePath === ADMIN_CONTESTS_PATH;
  const isEditMode = Boolean(editSlug);
  const {
    contest: existingContest,
    isLoading: existingContestLoading,
    isError: existingContestError,
  } = useInstituteContestBySlug(editSlug ?? "", editContestId);
  const { contests: existingContests, totalCount: existingContestCount, isLoading: existingContestsLoading } = useInstituteContests({
    page: 1,
    pageSize: 50,
  });
  const createContestMutation = useCreateInstituteContestMutation();
  const updateContestMutation = useUpdateInstituteContestMutation();
  const { data: batchesData, isLoading: batchesLoading } = useInstituteBatches({ enabled: !isAdminConsole });
  const { data: institutionsLookup, isLoading: institutionsLoading } = useContestInstitutions(isAdminConsole);
  const institutions = useMemo(
    () => institutionsLookup?.institutions ?? [],
    [institutionsLookup?.institutions],
  );
  const globalLearnerCount = institutionsLookup?.globalLearnerCount ?? 0;
  const storageKey = `skillos_contest_wizard_draft_${isAdminConsole ? "admin" : "institute"}`;
  const [savingTarget, setSavingTarget] = useState<"draft" | "upcoming" | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const [currentStep, setCurrentStep] = useState(() => {
    if (isEditMode || typeof window === "undefined") return 1;
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { currentStep?: number };
        if (typeof parsed.currentStep === "number" && parsed.currentStep >= 1 && parsed.currentStep <= 5) {
          return parsed.currentStep;
        }
      }
    } catch {
      // Ignore malformed draft storage
    }
    return 1;
  });
  const [draftState, setDraftState] = useState<ContestWizardState>(() => {
    const initial = createInitialWizardState(
      existingContestCount + 1,
      isAdminConsole ? "public" : "private",
    );
    const templatePatch: Partial<ContestWizardState> =
      templateParam === "dsa-sprint"
        ? {
            category: "sprint",
            durationMinutes: 60,
            scoringStyle: "icpc",
            scoringModel: "icpc",
          }
        : templateParam === "lab-exam"
          ? {
              category: "lab",
              durationMinutes: 90,
              scoringStyle: "accuracy",
              scoringModel: "ioi",
              fullScreenEnforcement: true,
              tabSwitchMonitor: true,
              aiPlagiarismScan: true,
              clipboardLock: true,
            }
          : templateParam === "hackathon"
            ? {
                category: "hackathon",
                durationMinutes: 180,
                scoringStyle: "accuracy",
                scoringModel: "ioi",
                partialCreditEvaluation: true,
              }
            : {};
    const withTemplate = { ...initial, ...templatePatch };
    if (isEditMode || typeof window === "undefined") return withTemplate;
    if (templateParam) return withTemplate;
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { state?: Partial<ContestWizardState> };
        if (parsed.state) {
          return { ...withTemplate, ...parsed.state };
        }
      }
    } catch {
      // Ignore malformed draft storage
    }
    return withTemplate;
  });
  const [editedByKey, setEditedByKey] = useState<Record<string, ContestWizardState>>({});

  const hydratedKey =
    isEditMode && existingContest ? `${existingContest.id}:${existingContest.slug}` : null;
  const mappedExisting = useMemo(
    () => (existingContest ? mapContestToWizardState(existingContest) : null),
    [existingContest],
  );
  const [hasSavedDraftCode] = useState(() => {
    if (isEditMode || typeof window === "undefined") return false;
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { state?: Partial<ContestWizardState> };
        return Boolean(parsed.state?.contestCode && parsed.state.contestCode !== "CONTEST-25");
      }
    } catch {
      // Ignore malformed draft storage
    }
    return false;
  });

  const defaultContestCode = useMemo(() => {
    if (isEditMode || existingContestsLoading || existingContests.length === 0) {
      return "CONTEST-25";
    }
    const usedCodes = new Set(existingContests.map((c) => c.code.trim().toUpperCase()));
    let nextIndex = Math.max(1, existingContestCount + 1);
    let candidate = `CONTEST-${24 + nextIndex}`;
    while (usedCodes.has(candidate)) {
      nextIndex += 1;
      candidate = `CONTEST-${24 + nextIndex}`;
    }
    return candidate;
  }, [isEditMode, existingContestsLoading, existingContests, existingContestCount]);

  const resolvedDraftState = useMemo(
    () =>
      !hasSavedDraftCode && draftState.contestCode === "CONTEST-25" && defaultContestCode !== "CONTEST-25"
        ? { ...draftState, contestCode: defaultContestCode }
        : draftState,
    [hasSavedDraftCode, draftState, defaultContestCode],
  );

  const state =
    hydratedKey && mappedExisting ? (editedByKey[hydratedKey] ?? mappedExisting) : resolvedDraftState;

  const setState = useCallback(
    (updater: ContestWizardState | ((prev: ContestWizardState) => ContestWizardState)) => {
      if (hydratedKey && mappedExisting) {
        setEditedByKey((prev) => {
          const current = prev[hydratedKey] ?? mappedExisting;
          const next = typeof updater === "function" ? updater(current) : updater;
          return { ...prev, [hydratedKey]: next };
        });
      } else {
        setDraftState(updater);
      }
    },
    [hydratedKey, mappedExisting],
  );

  useEffect(() => {
    if (isEditMode) return;
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify({ currentStep, state }));
    } catch {
      // Ignore storage quota errors
    }
  }, [isEditMode, storageKey, currentStep, state]);

  const shouldLoadCourses = !isAdminConsole || Boolean(state.universityId);
  const { data: coursesData, isLoading: coursesLoading } = useInstituteCoursesTable(
    {
      page: 1,
      pageSize: 100,
      universityId: isAdminConsole ? (state.universityId ?? undefined) : undefined,
    },
    { enabled: shouldLoadCourses },
  );

  const courseItems = useMemo(
    () => (shouldLoadCourses ? (coursesData?.items ?? []).filter((c) => Boolean(c.title)) : []),
    [coursesData, shouldLoadCourses],
  );

  const courseOptions = useMemo<WizardCourseOption[]>(() => {
    const titleCounts = new Map<string, number>();
    for (const item of courseItems) {
      titleCounts.set(item.title, (titleCounts.get(item.title) ?? 0) + 1);
    }

    return courseItems.map((item) => {
      const offeringId = item.programmeCourseId ?? item.id;
      const isDuplicateTitle = (titleCounts.get(item.title) ?? 0) > 1;
      const contextParts = [
        item.courseCode || null,
        item.departmentName || null,
        item.semester > 0 ? `Sem ${item.semester}` : null,
      ].filter(Boolean);

      return {
        id: offeringId,
        label:
          isDuplicateTitle && contextParts.length > 0
            ? `${item.title} (${contextParts.join(" • ")})`
            : item.title,
        courseName: item.title,
      };
    });
  }, [courseItems]);

  const selectedInstitution = useMemo(
    () => institutions.find((inst) => inst.id === state.universityId) ?? null,
    [institutions, state.universityId],
  );

  const cohorts = useMemo<WizardCohortOption[]>(
    () =>
      isAdminConsole
        ? (selectedInstitution?.cohorts ?? []).map((c) => ({
            id: c.id,
            name: c.name,
            shortLabel: c.code || c.name,
            enrolled: c.studentCount ?? 0,
            badgeNote: `${c.studentCount ?? 0} enrolled`,
          }))
        : (batchesData?.batches ?? []).map((batch) => ({
            id: batch.id ?? batch.code ?? batch.name,
            name: batch.name,
            shortLabel: batch.code || batch.name,
            enrolled: batch.studentCount,
            badgeNote: `${batch.studentCount} enrolled`,
          })),
    [isAdminConsole, selectedInstitution, batchesData],
  );
  const cohortsLoading = isAdminConsole ? institutionsLoading : batchesLoading;
  const hostInstitutionName = isAdminConsole
    ? (selectedInstitution?.name ?? "Global Contest (All Learners)")
    : (batchesData?.universityName || "Your Institution");

  const [step1Errors, setStep1Errors] = useState<Record<string, string>>({});
  const [step2Errors, setStep2Errors] = useState<Record<string, string>>({});

  const patchState = (patch: Partial<ContestWizardState>) => {
    setState((prev) => ({ ...prev, ...patch }));
    const clearKeys = (prev: Record<string, string>) => {
      const next = { ...prev };
      let changed = false;
      for (const key of Object.keys(patch)) {
        if (key in next) {
          delete next[key];
          changed = true;
        }
      }
      return changed ? next : prev;
    };
    setStep1Errors(clearKeys);
    setStep2Errors(clearKeys);
  };

  const stepMeta = WIZARD_STEPS[currentStep - 1];

  const validateStep = (step: number): boolean => {
    const schema =
      step === 1
        ? contestStep1Schema
        : step === 2
          ? contestStep2Schema
          : step === 3
            ? contestStep3Schema
            : step === 4
              ? contestStep4Schema
              : null;
    if (!schema) return true;
    const result = schema.safeParse(state);
    if (!result.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      if (step === 1) {
        setStep1Errors(nextErrors);
        const firstKey = String(result.error.issues[0]?.path[0] ?? "");
        const fieldIdMap: Record<string, string> = {
          title: "wiz-title",
          contestCode: "wiz-contest-code",
          guidelines: "wiz-guidelines",
          selectedCohortIds: "wiz-cohorts",
        };
        const targetId = fieldIdMap[firstKey];
        if (targetId) {
          requestAnimationFrame(() => {
            const el = document.getElementById(targetId);
            el?.scrollIntoView({ behavior: "smooth", block: "center" });
            el?.focus();
          });
        }
      } else if (step === 2) {
        setStep2Errors(nextErrors);
        const firstKey = String(result.error.issues[0]?.path[0] ?? "");
        const fieldIdMap: Record<string, string> = {
          startDateTime: "wiz-start",
          endDateTime: "wiz-end",
        };
        const targetId = fieldIdMap[firstKey];
        if (targetId) {
          requestAnimationFrame(() => {
            const el = document.getElementById(targetId);
            el?.scrollIntoView({ behavior: "smooth", block: "center" });
            el?.focus();
          });
        }
      }
      toast.error(result.error.issues[0]?.message ?? "Please fix the form errors to continue.");
      return false;
    }
    if (step === 1) setStep1Errors({});
    if (step === 2) setStep2Errors({});
    return true;
  };

  const validateCurrentStep = (): boolean => {
    if (currentStep < 5) {
      return validateStep(currentStep);
    }
    for (const step of [1, 2, 3, 4]) {
      if (!validateStep(step)) {
        setCurrentStep(step);
        return false;
      }
    }
    return true;
  };

  const handleBack = () => {
    if (currentStep === 1) {
      setIsLeaving(true);
      router.push(
        isEditMode && editSlug
          ? contestMonitorPath(contestsBasePath, editSlug, editContestId ?? existingContest?.id)
          : contestsBasePath,
      );
      return;
    }
    setCurrentStep((s) => Math.max(1, s - 1));
  };

  const handleNextOrPublish = async () => {
    if (!validateCurrentStep()) return;
    if (currentStep === 1) {
      const code = state.contestCode.trim();
      try {
        const res = await api.instituteContests.checkCode(
          code,
          isAdminConsole ? state.universityId : undefined,
          editContestId ?? existingContest?.id,
        );
        if (res.data && !res.data.available) {
          const msg = `Contest code "${code}" is already in use. Please choose a different code.`;
          setStep1Errors((prev) => ({ ...prev, contestCode: msg }));
          toast.error(msg);
          return;
        }
      } catch {
        // If check-code fails transiently, fall back to server-side check on submit
      }
    }
    if (currentStep < 5) {
      const nextStep = currentStep + 1;
      setMaxReachedStep((prev) => Math.max(prev, nextStep));
      setCurrentStep(nextStep);
      return;
    }
    void saveContest("upcoming");
  };

  const saveContest = async (targetStatus: "draft" | "upcoming" | "live") => {
    if (!state.title.trim()) {
      toast.error("Please enter a Contest Title.");
      setCurrentStep(1);
      return;
    }

    setSavingTarget(targetStatus === "draft" ? "draft" : "upcoming");

    const baseSlug = slugifyTitle(state.title) || `contest-${Date.now()}`;
    const uniqueSlug = existingContests.some((c) => c.slug === baseSlug)
      ? `${baseSlug}-${Date.now().toString().slice(-4)}`
      : baseSlug;

    const existingCodes = new Set(existingContests.map((c) => c.code.toUpperCase()));
    let uniqueCode = state.contestCode.trim().toUpperCase();
    if (!uniqueCode) {
      let seq = 25 + existingContests.length + 1;
      while (existingCodes.has(`CONTEST-${seq}`)) {
        seq += 1;
      }
      uniqueCode = `CONTEST-${seq}`;
    }

    const mappedLanguages = state.languages;

    const sharedPayload = {
      title: state.title.trim(),
      subtitle: state.contestSubtitle.trim() || null,
      seriesName: state.seriesName.trim() || null,
      guidelines: state.guidelines.trim() || null,
      category: state.category,
      competencyTier: state.competencyTier,
      scope: state.scope,
      domains: state.domains,
      environments: state.environments,
      cohortIds: state.selectedCohortIds,
      universityId: isAdminConsole ? state.universityId : undefined,
      programmeCourseId: state.programmeCourseId,
      linkedCourseLabel: state.courseName || null,
      startAtUtc: new Date(state.startDateTime || Date.now()).toISOString(),
      endAtUtc: state.endDateTime ? new Date(state.endDateTime).toISOString() : null,
      flexibleStartWindow: state.flexibleStartWindow,
      durationMinutes: state.durationMinutes,
      sessionType: state.sessionType,
      gracePeriodEnabled: state.gracePeriodEnabled,
      languages: mappedLanguages,
      fullScreenEnforcement: state.fullScreenEnforcement,
      tabSwitchMonitor: state.tabSwitchMonitor,
      tabSwitchLimit: state.tabSwitchMonitor
        ? existingContest?.tabSwitchLimit && existingContest.tabSwitchLimit > 0
          ? existingContest.tabSwitchLimit
          : 3
        : 0,
      aiPlagiarismScan: state.aiPlagiarismScan,
      clipboardLock: state.clipboardLock,
      partialCreditEvaluation: state.partialCreditEvaluation,
      scoringStyle: state.scoringStyle,
      scoringModel: state.scoringModel,
      realTimeLeaderboard: state.realTimeLeaderboard,
      freezeLeaderboardMinutes: state.freezeLeaderboard ? 20 : 0,
      anonymousHandles: state.anonymousHandles,
      autoIssueCertificate: state.autoIssueCertificate,
      completionBenchmark: state.completionBenchmark,
      virtualReplay: true,
      problems: state.problems.map((p) => ({
        code: p.code,
        title: p.title,
        difficulty: p.difficulty,
        points: p.points,
        testCasesCount: p.testCases?.length ?? 0,
        hiddenCasesCount: p.testCases?.filter((testCase) => testCase.isHidden).length ?? 0,
        tags: p.tags,
        description: p.description?.trim() || null,
        setupSql: p.setupSql?.trim() || null,
        runnerTemplateOverrides: p.runnerTemplateOverrides ?? null,
        functionSignature: p.functionSignature ?? null,
        testCases: (p.testCases ?? []).map(({ title, input, expectedOutput, isHidden, pointsWeight }) => ({
          title,
          input,
          expectedOutput,
          isHidden,
          pointsWeight,
        })),
      })),
    };

    try {
      if (isEditMode && editSlug) {
        const nextStatus =
          targetStatus === "draft"
            ? "draft"
            : existingContest?.status === "live" || existingContest?.status === "ended"
              ? existingContest.status
              : "upcoming";

        const response = await updateContestMutation.mutateAsync({
          slug: editSlug,
          contestId: editContestId ?? existingContest?.id,
          payload: {
            ...sharedPayload,
            status: nextStatus,
          },
        });

        const updatedSlug = response.data?.slug ?? editSlug;
        const updatedId = response.data?.id ?? editContestId ?? existingContest?.id;
        toast.success(`Updated "${state.title.trim()}".`);
        router.push(contestMonitorPath(contestsBasePath, updatedSlug, updatedId));
        return;
      }

      const response = await createContestMutation.mutateAsync({
        ...sharedPayload,
        slug: uniqueSlug,
        code: uniqueCode,
        status: targetStatus,
      });

      const createdSlug = response.data?.slug ?? uniqueSlug;
      const createdId = response.data?.id;
      try {
        window.sessionStorage.removeItem(storageKey);
      } catch {
        // Ignore storage errors
      }
      toast.success(
        targetStatus === "draft"
          ? `Saved "${state.title.trim()}" as draft.`
          : `Published "${state.title.trim()}".`,
      );

      router.push(
        targetStatus === "draft" ? contestsBasePath : contestMonitorPath(contestsBasePath, createdSlug, createdId),
      );
    } catch (error) {
      const message = getErrorMessage(
        error,
        isEditMode ? "Failed to update contest. Please try again." : "Failed to create contest. Please try again.",
      );
      if (message.toLowerCase().includes("code") && message.toLowerCase().includes("already exists")) {
        setCurrentStep(1);
      }
      toast.error(message);
      setSavingTarget(null);
    }
  };

  const [maxReachedStep, setMaxReachedStep] = useState(isEditMode ? 5 : 1);
  const effectiveMaxReachedStep = Math.max(maxReachedStep, currentStep);

  const completedSteps = WIZARD_STEPS.filter((item) => item.step <= effectiveMaxReachedStep);
  const upcomingSteps = WIZARD_STEPS.filter((item) => item.step > effectiveMaxReachedStep);
  const isSubmitting = createContestMutation.isPending || updateContestMutation.isPending;

  if (isEditMode && existingContestLoading) {
    return (
      <div className="flex flex-col gap-5 pt-2 pb-4">
        <div className="h-24 animate-pulse rounded-[20px] border border-border bg-white" />
        <div className="h-[52px] animate-pulse rounded-full border border-border bg-white" />
        <div className="h-[420px] animate-pulse rounded-[20px] border border-border bg-white" />
      </div>
    );
  }

  if (isEditMode && (existingContestError || !existingContest)) {
    return (
      <div className="mx-auto max-w-lg py-12">
        <div className="rounded-[20px] border border-border bg-white p-8 text-center">
          <h1 className="text-lg font-bold text-foreground">Contest not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            We could not load this contest for editing.
          </p>
          <Button
            type="button"
            onClick={() => router.push(contestsBasePath)}
            className="mt-6 h-10 rounded-full bg-brand px-5 text-xs font-semibold text-white hover:bg-brand-hover cursor-pointer"
          >
            Back to Contests
          </Button>
        </div>
      </div>
    );
  }

  if (
    isEditMode &&
    existingContest &&
    (existingContest.status === "live" || existingContest.status === "ended")
  ) {
    return (
      <div className="mx-auto max-w-lg py-12">
        <div className="rounded-[20px] border border-border bg-white p-8 text-center">
          <h1 className="text-lg font-bold text-foreground">Contest cannot be edited</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Only draft or upcoming contests can be edited. Live or completed contests are locked to preserve active attempts and standings.
          </p>
          <Button
            type="button"
            onClick={() =>
              router.push(contestMonitorPath(contestsBasePath, existingContest.slug, existingContest.id))
            }
            className="mt-6 h-10 rounded-full bg-brand px-5 text-xs font-semibold text-white hover:bg-brand-hover cursor-pointer"
          >
            Back to Live Monitor
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 pt-2 pb-4">
      {/* Step Pill & Title */}
      <div>
        <span className="inline-flex h-[30px] items-center rounded-[27px] bg-brand-soft px-4 text-[11px] font-bold uppercase tracking-wider text-brand">
          {isEditMode ? `EDITING • ${stepMeta.pill}` : stepMeta.pill}
        </span>
        <h1 className="mt-3 text-[26px] font-bold leading-tight tracking-tight text-foreground sm:text-[30px]">
          {isEditMode && currentStep === 5 ? "Review & Save Changes" : stepMeta.title}
        </h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground">{stepMeta.subtitle}</p>
      </div>

      {/* 5-Step Stepper: single-row scrollable strip on mobile, Figma split track on md+ */}
      <nav aria-label="Contest creation steps">
        <div className="flex items-center gap-1.5 overflow-x-auto rounded-full bg-white p-1.5 shadow-[0px_2px_10px_0px_rgba(77,51,204,0.06)] md:hidden">
          {WIZARD_STEPS.map((item) => {
            const isCurrent = item.step === currentStep;
            const isReachable = item.step <= effectiveMaxReachedStep && !isCurrent;
            const isCompleted = item.step < currentStep;
            const isUpcoming = item.step > effectiveMaxReachedStep;
            return (
              <button
                key={item.step}
                type="button"
                disabled={isCurrent || isUpcoming}
                onClick={() => {
                  if (isReachable) setCurrentStep(item.step);
                }}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold transition-colors",
                  isCurrent && "bg-brand-tint font-bold text-brand",
                  isReachable && "cursor-pointer text-emerald-700 hover:bg-emerald-50/70",
                  isUpcoming && "cursor-not-allowed text-muted-foreground/80",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                    isCurrent && "bg-brand text-white",
                    (isCompleted || isReachable) && !isCurrent && "bg-emerald-600 text-white",
                    isUpcoming && "bg-brand-tint text-muted-foreground/80",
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
            className="flex min-h-[50px] flex-wrap items-center justify-around gap-2 rounded-full bg-white px-4 py-1.5"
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
                      isCurrent ? "bg-brand" : "bg-emerald-600",
                    )}
                  >
                    {item.step}
                  </span>
                  <span className={cn(isCurrent ? "text-brand" : "text-emerald-700")}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          {upcomingSteps.length > 0 && (
            <div
              style={{ flexGrow: upcomingSteps.length, flexBasis: 0 }}
              className="flex min-h-[50px] flex-wrap items-center justify-around gap-2 rounded-full bg-white px-4 py-1.5"
            >
              {upcomingSteps.map((item) => (
                <div
                  key={item.step}
                  aria-disabled="true"
                  title="Complete current step to unlock"
                  className="inline-flex h-[38px] cursor-not-allowed select-none items-center gap-2.5 rounded-full px-2.5 text-[14px] font-medium text-muted-foreground/80"
                >
                  <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-brand-tint text-[13px] font-bold text-muted-foreground/80">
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
      {currentStep === 1 && (
        <Step1BasicInfo
          state={state}
          onChange={patchState}
          cohorts={cohorts}
          cohortsLoading={cohortsLoading}
          courses={courseOptions}
          coursesLoading={coursesLoading}
          hostInstitutionName={hostInstitutionName}
          isAdminConsole={isAdminConsole}
          institutions={institutions}
          institutionsLoading={institutionsLoading}
          globalLearnerCount={globalLearnerCount}
          contestCodeEditable={!isEditMode}
          errors={step1Errors}
        />
      )}
      {currentStep === 2 && <Step2Schedule state={state} onChange={patchState} errors={step2Errors} />}
      {currentStep === 3 && <Step3Challenges state={state} onChange={patchState} />}
      {currentStep === 4 && <Step4Scoring state={state} onChange={patchState} />}
      {currentStep === 5 && (
        <Step5Review
          state={state}
          cohorts={cohorts}
          globalLearnerCount={globalLearnerCount}
          isGlobalContest={isAdminConsole && state.scope === "public"}
          onJumpToStep={setCurrentStep}
        />
      )}

      {/* Bottom Action Footer */}
      <div className="flex min-h-[85px] flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#EDEBF8] bg-white px-4 py-3.5 sm:px-6 sm:py-4">
        <Button
          type="button"
          variant="ghost"
          disabled={isLeaving || savingTarget !== null || isSubmitting}
          onClick={handleBack}
          className="h-10 gap-1.5 rounded-full px-4 text-sm font-semibold text-foreground cursor-pointer disabled:opacity-60"
        >
          {isLeaving ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <FluidArrowLeft size={16} strokeWidth={2.2} />
          )}
          {isLeaving ? "Leaving..." : "Back"}
        </Button>

        <div className="flex w-full flex-col-reverse gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
          {(!isEditMode || existingContest?.status === "draft") && (
            <Button
              type="button"
              variant="outline"
              disabled={isLeaving || savingTarget !== null || isSubmitting}
              onClick={() => saveContest("draft")}
              className="h-11 w-full gap-2 rounded-full border-border px-5 text-sm font-semibold text-foreground cursor-pointer disabled:opacity-60 sm:w-auto sm:px-6"
            >
              {savingTarget === "draft" && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              {savingTarget === "draft" ? "Saving Draft..." : "Save Draft"}
            </Button>
          )}
          <Button
            type="button"
            disabled={isLeaving || savingTarget !== null || isSubmitting}
            onClick={handleNextOrPublish}
            className="h-11 w-full gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white shadow-xs hover:bg-brand-hover cursor-pointer disabled:opacity-60 sm:w-auto sm:px-6"
          >
            {savingTarget === "upcoming" && (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {savingTarget === "upcoming"
                ? isEditMode
                  ? "Saving..."
                  : "Publishing..."
                : isEditMode && currentStep === 5
                  ? "Save Changes"
                  : stepMeta.nextLabel}
            </span>
            {savingTarget !== "upcoming" && (
              <FluidArrowRight size={16} strokeWidth={2.2} />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
