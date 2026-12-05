import { z } from "zod";

/**
 * Valid education/career stages supported in SkillOS.
 */
export const EDUCATION_STAGES = [
  "School",
  "Diploma",
  "Undergraduate",
  "Postgraduate",
  "Working Professional",
  "Career Switcher",
  "Other",
] as const;

export type EducationStage = (typeof EDUCATION_STAGES)[number];

/**
 * Base validation schema for Step 1: Education Details & Academic/Role Background.
 */
export const educationBackgroundBaseSchema = z.object({
  stage: z.string().trim().min(1, "Please select your current education or career stage"),
  customStage: z.string().trim().max(100, "Custom stage title is too long").nullable().optional(),
  course: z
    .string()
    .trim()
    .min(1, "Please select or enter your course / current role")
    .max(150, "Course / role title is too long"),
  institution: z
    .string()
    .trim()
    .max(200, "Institution name is too long")
    .nullable()
    .optional()
    .transform((val) => (val === "" ? null : val)),
});

export const educationBackgroundSchema = educationBackgroundBaseSchema.refine(
  (data) => {
    if (data.stage === "Other") {
      return typeof data.customStage === "string" && data.customStage.trim().length > 0;
    }
    return true;
  },
  {
    message: "Please enter your custom education or career stage.",
    path: ["customStage"],
  }
);

export type EducationBackgroundValues = z.infer<typeof educationBackgroundSchema>;

/**
 * Validation schema for Step 2: Learning Language and Target Role.
 */
export const skillsAndRoleSchema = z.object({
  targetRole: z
    .string()
    .trim()
    .max(200, "Target role is too long")
    .optional(),
  targetRoles: z
    .array(z.string().trim().min(1).max(150))
    .min(1, "Please select at least one target engineering role")
    .max(10, "You can select up to 10 target roles"),
  language: z
    .string()
    .trim()
    .min(1, "Please select your preferred learning language")
    .max(100, "Language selection is too long"),
  skills: z.array(z.string()).max(20, "You can select up to 20 skills").optional(),
});

export type SkillsAndRoleValues = z.infer<typeof skillsAndRoleSchema>;

/**
 * Validation schema for Step 3: Diagnostic Assessment status.
 */
export const assessmentStatusSchema = z.object({
  assessmentStatus: z.enum(["started", "skipped", "completed"]).default("completed"),
});

export type AssessmentStatusValues = z.infer<typeof assessmentStatusSchema>;

/**
 * Full Onboarding Profile Payload Schema (persisted to backend).
 */
export const completeOnboardingBaseSchema = educationBackgroundBaseSchema
  .merge(skillsAndRoleSchema)
  .extend({
    universityId: z.string().uuid().nullable().optional(),
    universityName: z.string().nullable().optional(),
    cohortId: z.string().uuid().nullable().optional(),
    assessmentStatus: z.enum(["started", "skipped", "completed"]).default("completed"),
    completedAt: z.string().datetime().optional(),
    isComplete: z.boolean().optional(),
  });

export const completeOnboardingSchema = completeOnboardingBaseSchema.refine(
  (data) => {
    if (data.stage === "Other") {
      return typeof data.customStage === "string" && data.customStage.trim().length > 0;
    }
    return true;
  },
  {
    message: "Please enter your custom education or career stage.",
    path: ["customStage"],
  }
);

export type CompleteOnboardingPayload = z.infer<typeof completeOnboardingBaseSchema>;
