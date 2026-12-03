import { z } from "zod";

const RESERVED_HANDLES = new Set(["me", "skills"]);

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
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens only")
    .refine((val) => !RESERVED_HANDLES.has(val), {
      message: "This handle is reserved and cannot be used",
    }),
  isPublic: z.boolean(),
});

export type PassportSettingsFormValues = z.infer<typeof passportSettingsSchema>;
