import { z } from "zod";
import { INVITE_EXPIRY_DAYS, type InviteExpiryDays } from "@/services/admin-institutes-api";

/** Mirrors the API's limits in `InstituteFields`, so the form fails where the server would. */
export const instituteDetailsSchema = z.object({
  name: z.string().trim().min(1, "Enter the institute's name").max(250, "Keep the name under 250 characters"),
  shortName: z.string().trim().max(100, "Keep the short name under 100 characters"),
  code: z
    .string()
    .trim()
    .min(1, "Enter a code for this institute")
    .max(50, "Keep the code under 50 characters")
    .regex(/^[A-Za-z0-9][A-Za-z0-9-]*$/, "Use letters, numbers and hyphens only"),
  country: z.string().trim().min(1, "Choose a country"),
  state: z.string().trim().min(1, "Choose a state"),
  city: z.string().trim().min(1, "Choose a city"),
  aliases: z.string().trim().max(500, "Keep the aliases under 500 characters"),
  logoUrl: z.string().trim().max(1000),
});

export const adminInviteSchema = z.object({
  fullName: z.string().trim().min(1, "Enter their full name").max(250, "Keep the name under 250 characters"),
  email: z
    .string()
    .trim()
    .min(1, "Enter their work email")
    .max(255, "That email address is too long")
    .pipe(z.email("Enter a complete email address, like name@institute.edu.in")),
  phone: z.string().trim().max(50, "That phone number is too long"),
});

const expirySchema = z
  .string()
  .refine((value) => (INVITE_EXPIRY_DAYS as readonly number[]).includes(Number(value)), "Choose how long the invite lasts");

const noteSchema = z.string().trim().max(1000, "Keep the note under 1,000 characters");

export const createInstituteSchema = instituteDetailsSchema.extend({
  inviteNow: z.boolean(),
  // Only validated while "Send invite now" is on: the form empties the list when it is turned off.
  admins: z
    .array(adminInviteSchema)
    .max(5, "Invite at most five admins at once")
    .superRefine((admins, ctx) => {
      // Mirrors CreateAdminInstituteValidator, which rejects the same address twice.
      const seen = new Set<string>();
      admins.forEach((admin, index) => {
        const email = admin.email.trim().toLowerCase();
        if (!email) return;
        if (seen.has(email)) {
          ctx.addIssue({ code: "custom", path: [index, "email"], message: "This email is already in the list" });
        }
        seen.add(email);
      });
    }),
  personalNote: noteSchema,
  expiresInDays: expirySchema,
});

export const inviteAdminSchema = adminInviteSchema.extend({
  personalNote: noteSchema,
  expiresInDays: expirySchema,
});

export type InstituteDetailsValues = z.infer<typeof instituteDetailsSchema>;
export type CreateInstituteValues = z.infer<typeof createInstituteSchema>;
export type InviteAdminValues = z.infer<typeof inviteAdminSchema>;

export const EXPIRY_OPTIONS = INVITE_EXPIRY_DAYS.map((days) => ({ value: String(days), label: `${days} days` }));

export const EMPTY_ADMIN = { fullName: "", email: "", phone: "" };

export function toExpiryDays(value: string): InviteExpiryDays {
  return Number(value) as InviteExpiryDays;
}

/** Empty string → null, so optional fields are absent rather than blank on the API. */
export function blankToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}
