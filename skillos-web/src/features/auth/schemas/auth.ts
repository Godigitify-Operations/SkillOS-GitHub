import { z } from "zod";

/**
 * Validation schema for the sign-in form.
 */
export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .pipe(z.email("Please enter a valid email address")),
  password: z
    .string()
    .min(1, "Password is required"),
});

export type SignInFormValues = z.infer<typeof signInSchema>;
