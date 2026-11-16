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
}

/**
 * Fetch master onboarding metadata options from the .NET backend API directly.
 */
export async function fetchOnboardingOptions(): Promise<OnboardingOptionsData | null> {
  try {
    const res = await publicApi.catalog.getOnboardingOptions();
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
    const res = await publicApi.catalog.getCourses(stage);
    return res.data?.courses ?? [];
  } catch (error) {
    console.error(`Failed to fetch courses for stage ${stage}:`, error);
    throw error;
  }
}

/**
 * Search and retrieve institutions catalog dynamically from .NET backend API.
 */
export async function fetchInstitutions(query?: string): Promise<string[]> {
  try {
    const res = await publicApi.catalog.getInstitutions(query, 50);
    return res.data?.institutions ?? [];
  } catch (error) {
    console.error("Failed to search institutions from backend:", error);
    return [];
  }
}

/**
 * Fetch tech roles catalog directly from .NET backend API.
 */
export async function fetchTechRoles(): Promise<string[]> {
  try {
    const res = await publicApi.catalog.getTechRoles();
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
    return {
      stage: (data.stage as EducationStage) ?? "School",
      educationStage: data.stage ?? "",
      customStage: data.customStage ?? undefined,
      course: data.course ?? "",
      institution: data.institution ?? "",
      targetRole: data.targetRole ?? "",
      language: data.language ?? "",
      learningLanguage: data.language ?? "",
      assessmentStatus: (data.assessmentStatus as "started" | "skipped" | "completed") ?? "completed",
      skills: data.skills ?? [],
    } as unknown as CompleteOnboardingPayload;
  } catch (error) {
    console.error("Failed to load onboarding profile:", error);
    return null;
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
      targetRole: stepData.targetRole,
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
