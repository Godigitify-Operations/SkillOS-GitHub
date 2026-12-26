import { z } from "zod";

export const inviteMentorSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Full name is required.")
    .max(200, "Full name must be at most 200 characters."),
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Enter a valid email address.")
    .max(255, "Email must be at most 255 characters."),
  title: z
    .string()
    .trim()
    .max(200, "Title must be at most 200 characters."),
  bio: z
    .string()
    .trim()
    .max(2000, "Bio must be at most 2000 characters."),
  courseId: z.string(),
});

export type InviteMentorFormValues = z.infer<typeof inviteMentorSchema>;

export const INVITE_MENTOR_DEFAULTS: InviteMentorFormValues = {
  fullName: "",
  email: "",
  title: "SkillOS Mentor",
  bio: "",
  courseId: "none",
};
