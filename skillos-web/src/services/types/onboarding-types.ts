export interface InstitutionsCatalogResponse {
  query?: string;
  institutions: string[];
}

export interface CoursesCatalogResponse {
  stage?: string;
  courses: string[];
  coursesByStage: Record<string, string[]>;
}

export interface RoleCategoryDto {
  category: string;
  roles: string[];
}

export interface TechRolesCatalogResponse {
  roles: string[];
  categories: RoleCategoryDto[];
}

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
  language?: string | null;
  assessmentStatus?: string | null;
  isComplete?: boolean;
  skills?: string[] | null;
}
