"use client";

import { useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthLayout } from "./auth-layout";
import { AuthCard, type AuthMode } from "./signin-card";
import { authModePath, FORGOT_PASSWORD_PATH, CREATE_PASSWORD_PATH } from "@/lib/routes";

/**
 * Unified Authentication Container coordinating:
 * - /auth?mode=signin -> Sign In card
 * - /auth?mode=signup -> Sign Up card
 *
 * Dedicated password recovery routes (/forgot-password and /create-password)
 * are handled by their own respective page routes.
 */
export function AuthContainer() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const modeParam = searchParams.get("mode")?.toLowerCase();
  const activeMode: AuthMode = modeParam === "signup" ? "signup" : "signin";

  // Redirect any legacy mode query parameters to dedicated routes
  useEffect(() => {
    if (
      modeParam === "forgot-password" ||
      modeParam === "forgot" ||
      modeParam === "forgot-passwd"
    ) {
      router.replace(FORGOT_PASSWORD_PATH);
    } else if (
      modeParam === "create-password" ||
      modeParam === "reset-password" ||
      modeParam === "reset" ||
      modeParam === "create-passwd"
    ) {
      const email = searchParams.get("email");
      const url = email
        ? `${CREATE_PASSWORD_PATH}?email=${encodeURIComponent(email)}`
        : CREATE_PASSWORD_PATH;
      router.replace(url);
    }
  }, [modeParam, router, searchParams]);

  const handleModeChange = useCallback(
    (nextMode: AuthMode) => {
      router.replace(authModePath(nextMode), { scroll: false });
    },
    [router],
  );

  return (
    <AuthLayout mode={activeMode}>
      <AuthCard
        initialMode={activeMode}
        onModeChange={handleModeChange}
      />
    </AuthLayout>
  );
}
