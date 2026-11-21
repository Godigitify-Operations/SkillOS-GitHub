import type { RoleCategoryDto } from "@/services/tech-roles-api";

export interface OnboardingOptionsResponse {
  educationStages: string[];
  coursesByStage: Record<string, string[]>;
  targetRoles: string[];
  roleCategories: RoleCategoryDto[];
  learningLanguages: string[];
  skills?: string[];
  topInstitutions: string[];
}

export interface LearnerOnboardingResponse {
  stage?: string | null;
  customStage?: string | null;
  course?: string | null;
  institution?: string | null;
  targetRole?: string | null;
  targetRoles?: string[] | null;
  language?: string | null;
  assessmentStatus?: string | null;
  completedAt?: string | null;
  isComplete: boolean;
  skills?: string[] | null;
}

export interface SaveLearnerOnboardingRequest {
  stage?: string | null;
  customStage?: string | null;
  course?: string | null;
  institution?: string | null;
  targetRole?: string | null;
  targetRoles?: string[] | null;
  language?: string | null;
  assessmentStatus?: string | null;
  isComplete?: boolean;
  skills?: string[] | null;
}
