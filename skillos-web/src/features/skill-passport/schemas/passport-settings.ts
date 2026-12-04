import { z } from "zod";

export const passportSettingsSchema = z.object({
  titleBadge: z
    .string()
    .trim()
    .min(1, "Headline badge is required")
    .max(120, "Headline badge must be at most 120 characters"),
  publicHandle: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Public handle is required")
    .max(80, "Public handle must be at most 80 characters")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use lowercase letters and numbers, separated by single hyphens",
    ),
  isPublic: z.boolean(),
});

export type PassportSettingsFormValues = z.infer<typeof passportSettingsSchema>;
