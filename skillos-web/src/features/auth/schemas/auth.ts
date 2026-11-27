import { z } from "zod";
import { passwordIssue } from "@/components/form/password-strength";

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

/**
 * Validation schema for the sign-up form matching the new Figma design.
 */
export const signUpSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(1, "First name is required")
      .max(100, "First name is too long"),
    lastName: z
      .string()
      .trim()
      .min(1, "Last name is required")
      .max(100, "Last name is too long"),
    fullName: z.string().optional(),
    email: z
      .string()
      .trim()
      .min(1, "Enter your email address")
      .max(256, "That email address is too long")
      .pipe(z.email("Enter a valid email address")),
    phone: z
      .string()
      .trim()
      .min(1, "Mobile number is required")
      .max(20, "Mobile number is too long")
      .regex(
        /^\+?[1-9][\d\s\-().]{6,19}$/,
        "Enter a valid international mobile number (e.g. +1 212 312 3123)",
      )
      .refine(
        (val) => {
          const digits = val.replace(/[\s\-().]/g, "");
          return /^\+?[1-9]\d{6,14}$/.test(digits);
        },
        {
          message: "Phone number must contain between 7 and 15 digits (E.164 standard)",
        },
      ),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must not exceed 128 characters")
      .superRefine((value, ctx) => {
        const issue = passwordIssue(value);
        if (issue) ctx.addIssue({ code: "custom", message: issue });
      }),
    confirmPassword: z
      .string()
      .min(1, "Please re-type your password"),
    agreeTerms: z
      .boolean()
      .refine((val) => val === true, "You must agree to the Terms of Service to continue"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine(
    (data) => `${data.firstName.trim()} ${data.lastName.trim()}`.length <= 200,
    {
      message: "Combined first and last name must not exceed 200 characters",
      path: ["lastName"],
    },
  );

export type SignUpFormValues = z.infer<typeof signUpSchema>;

/**
 * Validation schema for requesting a password reset verification code.
 */
export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .pipe(z.email("Please enter a valid email address")),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

/**
 * Validation schema for verifying the reset code and setting a new password.
 */
export const resetPasswordSchema = z
  .object({
    email: z
      .string()
      .trim()
      .min(1, "Email is required")
      .pipe(z.email("Please enter a valid email address")),
    code: z
      .string()
      .trim()
      .length(6, "Verification code must be 6 digits"),
    newPassword: z
      .string()
      .superRefine((value, ctx) => {
        const issue = passwordIssue(value);
        if (issue) ctx.addIssue({ code: "custom", message: issue });
      }),
    confirmPassword: z
      .string()
      .min(1, "Please confirm your password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

/**
 * Validation schema for the 2-field create new password form.
 */
export const createPasswordSchema = z
  .object({
    email: z.string().trim().email("Please enter a valid email address").or(z.literal("")).optional(),
    code: z.string().trim().length(6, "Verification code must be 6 digits").or(z.literal("")).optional(),
    newPassword: z
      .string()
      .min(1, "Password is required")
      .superRefine((value, ctx) => {
        const issue = passwordIssue(value);
        if (issue) ctx.addIssue({ code: "custom", message: issue });
      }),
    confirmPassword: z
      .string()
      .min(1, "Please confirm your password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type CreatePasswordFormValues = z.infer<typeof createPasswordSchema>;

