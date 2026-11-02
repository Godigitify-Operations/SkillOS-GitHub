import {
  CompleteOnboardingPayload,
  educationBackgroundSchema,
  skillsAndRoleSchema,
  EducationBackgroundValues,
  SkillsAndRoleValues,
} from "@/features/onboarding/schemas/onboarding";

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
  topInstitutions: string[];
}

/**
 * Fetch master onboarding metadata options (stages, courses, roles, languages, top institutions) from the backend.
 */
export async function fetchOnboardingOptions(): Promise<OnboardingOptionsData | null> {
  try {
    const res = await fetch("/api/onboarding/options", { cache: "no-store" });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data ?? null;
  } catch (error) {
    console.error("Failed to fetch onboarding options from backend:", error);
    return null;
  }
}

/**
 * Fetch stage-specific courses dynamically from backend API.
 */
export async function fetchCoursesForStage(stage: string): Promise<string[]> {
  try {
    const res = await fetch(`/api/onboarding/courses?stage=${encodeURIComponent(stage)}`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = await res.json();
    return json.courses ?? [];
  } catch (error) {
    console.error(`Failed to fetch courses for stage ${stage}:`, error);
    return [];
  }
}

/**
 * Search and retrieve institutions catalog dynamically from backend API.
 */
export async function fetchInstitutions(query?: string): Promise<string[]> {
  try {
    const url = query
      ? `/api/onboarding/institutions?q=${encodeURIComponent(query)}`
      : "/api/onboarding/institutions";
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return [];
    const json = await res.json();
    return json.institutions ?? [];
  } catch (error) {
    console.error("Failed to search institutions from backend:", error);
    return [];
  }
}

/**
 * Fetch the current user's onboarding profile or draft from the backend.
 */
export async function getOnboardingProfile(): Promise<CompleteOnboardingPayload | null> {
  try {
    const res = await fetch("/api/onboarding/profile", {
      method: "GET",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data: OnboardingApiResponse = await res.json();
    return data.profile ?? null;
  } catch (error) {
    console.error("Failed to load onboarding profile:", error);
    return null;
  }
}

/**
 * Persist an onboarding draft step or completed profile to the backend.
 */
export async function saveOnboardingStep(
  stepData: Partial<CompleteOnboardingPayload> & { isComplete?: boolean }
): Promise<OnboardingApiResponse> {
  const res = await fetch("/api/onboarding/profile", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(stepData),
  });

  const json = await res.json().catch(() => ({}));

  if (!res.ok || json.success === false) {
    throw new Error(json.message || `Failed to save onboarding step (status: ${res.status})`);
  }

  return json;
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
