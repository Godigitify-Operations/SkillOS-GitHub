import { StatusCodes } from "http-status-codes";
import { isApiError } from "@/services/errors";
import {
  CompleteOnboardingPayload,
  type EducationStage,
} from "@/features/onboarding/schemas/onboarding";
import { api, publicApi } from "@/api/client";
import type { SaveLearnerOnboardingRequest } from "./types/onboarding-types";

export interface OnboardingApiResponse {
  success: boolean;
  hasProfile?: boolean;
  isComplete?: boolean;
  profile?: CompleteOnboardingPayload | null;
  message?: string;
}

export interface OnboardingOptionsData {
  educationStages: string[];
  coursesByStage: Record<string, string[]>;
  targetRoles: string[];
  learningLanguages: string[];
  skills?: string[];
  topInstitutions: string[];
  maxTargetRoles?: number;
}

/**
 * Fetch master onboarding metadata options from the .NET backend API directly.
 */
export async function fetchOnboardingOptions(): Promise<OnboardingOptionsData | null> {
  try {
    const res = await publicApi.onboarding.getOptions();
    return res.data ?? null;
  } catch (error) {
    console.error("Failed to fetch onboarding options from backend:", error);
    return null;
  }
}

/**
 * Fetch stage-specific courses dynamically from .NET backend API.
 */
export async function fetchCoursesForStage(stage: string): Promise<string[]> {
  try {
    const res = await publicApi.courses.getByStage(stage);
    return res.data?.courses ?? [];
  } catch (error) {
    console.error(`Failed to fetch courses for stage ${stage}:`, error);
    throw error;
  }
}

/**
 * Search institutions from the .NET backend API.
 */
export async function fetchInstitutions(query?: string): Promise<string[]> {
  try {
    const res = await publicApi.institutions.search(query, 50);
    return res.data?.institutions ?? [];
  } catch (error) {
    console.error("Failed to search institutions from backend:", error);
    return [];
  }
}

/**
 * Fetch tech roles directly from the .NET backend API.
 */
export async function fetchTechRoles(): Promise<string[]> {
  try {
    const res = await publicApi.techRoles.getAll();
    return res.data?.roles ?? [];
  } catch (error) {
    console.error("Failed to fetch tech roles from backend:", error);
    return [];
  }
}

/**
 * Fetch the current user's onboarding profile or draft from the backend.
 */
export async function getOnboardingProfile(): Promise<CompleteOnboardingPayload | null> {
  try {
    const res = await api.onboarding.getProfile();
    const data = res.data;
    if (!data) return null;

    const targetRoles = Array.isArray(data.targetRoles) && data.targetRoles.length > 0
      ? data.targetRoles
      : data.targetRole
        ? [data.targetRole.trim()]
        : [];

    return {
      stage: (data.stage as EducationStage) || undefined,
      educationStage: data.stage ?? "",
      customStage: data.customStage ?? undefined,
      course: data.course ?? "",
      institution: data.institution ?? "",
      universityId: (data as CompleteOnboardingPayload & { universityId?: string | null }).universityId ?? undefined,
      universityName: (data as CompleteOnboardingPayload & { universityName?: string | null }).universityName ?? undefined,
      cohortId: (data as CompleteOnboardingPayload & { cohortId?: string | null }).cohortId ?? undefined,
      targetRole: targetRoles[0] ?? data.targetRole ?? "",
      targetRoles,
      language: data.language ?? "",
      learningLanguage: data.language ?? "",
      assessmentStatus: (data.assessmentStatus as "started" | "skipped" | "completed") ?? "completed",
      isComplete: Boolean(data.isComplete),
      skills: data.skills ?? [],
    } as unknown as CompleteOnboardingPayload;
  } catch (error: unknown) {
    if (isApiError(error) && (error.isNotFound || error.status === StatusCodes.NO_CONTENT)) {
      return null;
    }
    console.error("Failed to load onboarding profile:", error);
    throw error;
  }
}

/**
 * Persist an onboarding draft step or completed profile to the backend.
 */
export async function saveOnboardingStep(
  stepData: Partial<CompleteOnboardingPayload> & { isComplete?: boolean; educationStage?: string; learningLanguage?: string }
): Promise<OnboardingApiResponse> {
  try {
    const payload: SaveLearnerOnboardingRequest = {
      stage: stepData.stage ?? stepData.educationStage,
      customStage: stepData.customStage,
      course: stepData.course,
      institution: stepData.institution,
      targetRole: stepData.targetRole ?? stepData.targetRoles?.[0],
      targetRoles: stepData.targetRoles,
      language: stepData.language ?? stepData.learningLanguage,
      assessmentStatus: stepData.assessmentStatus,
      isComplete: stepData.isComplete,
      skills: stepData.skills,
    };

    const res = await api.onboarding.saveProfile(payload);
    return {
      success: true,
      isComplete: res.data?.isComplete,
      hasProfile: true,
    };
  } catch (error: unknown) {
    const err = error as { message?: string };
    throw new Error(err?.message || "Failed to save onboarding step");
  }
}

/**
 * Submit the final complete onboarding profile to the backend with isComplete: true.
 */
export async function completeOnboarding(
  payload?: Partial<CompleteOnboardingPayload>
): Promise<OnboardingApiResponse> {
  return saveOnboardingStep({
    ...(payload ?? {}),
    isComplete: true,
  });
}
