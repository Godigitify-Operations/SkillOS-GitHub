"use client";

import { AuthCard, type AuthCardProps } from "./signin-card";

/**
 * Convenient wrapper for components or pages requesting SignUpCard.
 * Supports in-place toggling to Sign In without changing the URL.
 */
export function SignUpCard(props: AuthCardProps) {
  return <AuthCard initialMode="signup" {...props} />;
}
