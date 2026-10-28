"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthLayout } from "./auth-layout";
import { AuthCard } from "./signin-card";
import { FORGOT_PASSWORD_PATH, CREATE_PASSWORD_PATH } from "@/lib/routes";

/**
 * Unified Authentication Container coordinating:
 * - /auth?mode=signin -> Sign In card
 * - /auth?mode=signup -> Sign Up card
 *
 * Dedicated password recovery routes (/forget-password and /create-password)
 * are handled by their own respective page routes.
 */
export function AuthContainer() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawMode = searchParams.get("mode")?.toLowerCase() || "signin";

  // Redirect any legacy mode query parameters to dedicated routes
  useEffect(() => {
    if (
      rawMode === "forgot-password" ||
      rawMode === "forgot" ||
      rawMode === "forgot-passwd"
    ) {
      router.replace(FORGOT_PASSWORD_PATH);
    } else if (
      rawMode === "create-password" ||
      rawMode === "reset-password" ||
      rawMode === "reset" ||
      rawMode === "create-passwd"
    ) {
      const email = searchParams.get("email");
      const url = email
        ? `${CREATE_PASSWORD_PATH}?email=${encodeURIComponent(email)}`
        : CREATE_PASSWORD_PATH;
      router.replace(url);
    }
  }, [rawMode, router, searchParams]);

  const isSignUp = rawMode === "signup";

  return (
    <AuthLayout mode={isSignUp ? "signup" : "signin"}>
      <AuthCard
        initialMode={isSignUp ? "signup" : "signin"}
        onModeChange={(nextMode) => {
          router.replace(`/auth?mode=${nextMode}`, { scroll: false });
        }}
      />
    </AuthLayout>
  );
}
