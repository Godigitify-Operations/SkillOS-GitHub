"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { HOME_PATH } from "@/lib/routes";
import { appLogin } from "@/services/app-auth-api";
import { appRegister } from "@/services/app-registration-api";
import { ErrorCode, getErrorMessage, isApiError } from "@/services/errors";
import {
  GOOGLE_DRAFT_STORAGE_KEY,
  GoogleAuthMode,
  type GoogleRegistrationDraft,
} from "@/services/google-api";

import { DIAL_CODE } from "../constants";
import { SocialSignIn } from "./social-sign-in";
import { SignInForm } from "./sign-in-form";
import { SignUpForm } from "./sign-up-form";
import type { SignInFormValues, SignUpFormValues } from "../schemas/auth";
import { useEmailVerification, normalizeEmail } from "../hooks/use-email-verification";

export type AuthMode = "signin" | "signup";

export interface AuthCardProps {
  initialMode?: AuthMode;
  redirectTo?: string;
  onSuccess?: () => void;
  onModeChange?: (mode: AuthMode) => void;
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

/**
 * Modular AuthCard container coordinating:
 * - In-place mode switching ("signin" <-> "signup") synchronized with /auth?mode=...
 * - Dynamic card width: original max-w-[430px] for signin, wide max-w-[480px] for signup
 * - SocialSignIn integration (stacked for signin, row for signup)
 * - Delegation of credentials form state to SignInForm and SignUpForm subcomponents
 */
export function AuthCard({
  initialMode = "signin",
  redirectTo,
  onSuccess,
  onModeChange,
}: AuthCardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Mode state: synchronized with URL query parameter
  const modeParam = searchParams.get("mode");
  const [mode, setMode] = useState<AuthMode>(
    modeParam === "signup" || modeParam === "signin" ? modeParam : initialMode
  );
  const [prevModeParam, setPrevModeParam] = useState(modeParam);

  if (modeParam !== prevModeParam) {
    setPrevModeParam(modeParam);
    if (modeParam === "signup" || modeParam === "signin") {
      setMode(modeParam);
    }
  }

  const [initialEmail, setInitialEmail] = useState("");
  const [googleDraft, setGoogleDraft] = useState<GoogleRegistrationDraft | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isNavigating, startNavigating] = useTransition();

  // Modular email verification hook
  const verification = useEmailVerification({
    onAccountExists: (message) => {
      toast.error(message, {
        description: "Sign in instead, or register with a different address.",
        action: {
          label: "Sign in",
          onClick: () => {
            setMode("signin");
            onModeChange?.("signin");
            router.replace("/auth?mode=signin", { scroll: false });
          },
        },
      });
    },
  });

  const isBusy = isSubmitting || isNavigating;

  // Toggle modes and sync URL
  const switchToSignUp = useCallback(() => {
    setMode("signup");
    onModeChange?.("signup");
    router.replace("/auth?mode=signup", { scroll: false });
  }, [onModeChange, router]);

  const switchToSignIn = useCallback(() => {
    setMode("signin");
    onModeChange?.("signin");
    router.replace("/auth?mode=signin", { scroll: false });
  }, [onModeChange, router]);

  // Google OAuth draft handler
  const applyGoogleDraft = useCallback(
    (draft: GoogleRegistrationDraft) => {
      setMode("signup");
      setGoogleDraft(draft);
      verification.setProof({
        token: draft.emailVerificationToken,
        destination: normalizeEmail(draft.email),
        source: "google",
      });
    },
    [verification],
  );

  // Check stored Google draft on mount
  const hasReadStoredDraft = useRef(false);
  useEffect(() => {
    if (hasReadStoredDraft.current) return;
    hasReadStoredDraft.current = true;

    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem(GOOGLE_DRAFT_STORAGE_KEY);
      sessionStorage.removeItem(GOOGLE_DRAFT_STORAGE_KEY);
    } catch {
      return;
    }
    if (!raw) return;

    try {
      const draft = JSON.parse(raw) as GoogleRegistrationDraft;
      if (draft?.email && draft.emailVerificationToken) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot read of external sessionStorage draft
        applyGoogleDraft(draft);
      }
    } catch {
      // Malformed draft
    }
  }, [applyGoogleDraft]);

  const handleGoogleError = useCallback(
    (code: string, message: string) => {
      if (mode === "signup" && code === ErrorCode.EmailAlreadyExists) {
        toast.error(message, {
          description: "Sign in instead, or register with a different address.",
          action: { label: "Sign in", onClick: switchToSignIn },
        });
        return;
      }
      toast.error(message);
    },
    [mode, switchToSignIn],
  );

  // Handle Sign In submission
  async function handleSignInSubmit(values: SignInFormValues) {
    setIsSubmitting(true);
    try {
      await appLogin({
        userName: values.email,
        password: values.password,
      });

      const next = redirectTo ? null : searchParams.get("next");
      const entry =
        redirectTo ?? (next ? `${HOME_PATH}?${new URLSearchParams({ next })}` : HOME_PATH);

      onSuccess?.();
      startNavigating(() => {
        router.replace(entry);
        router.refresh();
      });
    } catch (error) {
      toast.error(getErrorMessage(error, "Sign in failed. Please check your credentials."));
    } finally {
      setIsSubmitting(false);
    }
  }

  // Handle Sign Up submission
  async function handleSignUpSubmit(
    values: SignUpFormValues,
    form: UseFormReturn<SignUpFormValues>,
  ) {
    if (!verification.proof) {
      toast.error("Please verify your email address to continue.");
      return;
    }

    setIsSubmitting(true);

    try {
      const phonePayload = values.phone && values.phone.trim() !== ""
        ? `${DIAL_CODE} ${digitsOnly(values.phone)}`
        : undefined;

      await appRegister({
        fullName: values.fullName,
        email: values.email,
        phone: phonePayload,
        password: values.password,
        emailVerificationToken: verification.proof.token,
      });

      const next = redirectTo ? null : searchParams.get("next");
      const entry =
        redirectTo ?? (next ? `${HOME_PATH}?${new URLSearchParams({ next })}` : HOME_PATH);

      onSuccess?.();
      startNavigating(() => {
        router.replace(entry);
        router.refresh();
      });
    } catch (error) {
      const message = getErrorMessage(error, "We couldn't create your account. Please try again.");
      if (isApiError(error)) {
        if (error.code === ErrorCode.VerificationNotVerified) {
          verification.setProof(null);
          form.setFocus("email");
        } else if (
          error.code === ErrorCode.EmailAlreadyExists ||
          error.code === ErrorCode.UserNameAlreadyExists
        ) {
          form.setError("email", { message });
          form.setFocus("email");
        } else if (error.code === ErrorCode.PhoneAlreadyExists) {
          form.setError("phone", { message });
          form.setFocus("phone");
        }
      }
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card
      suppressHydrationWarning
      className={cn(
        "w-full rounded-[28px] border border-neutral-100 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-[max-width,padding] duration-200",
        mode === "signup"
          ? "max-w-[490px] sm:max-w-[500px] p-6 sm:px-8 sm:py-7"
          : "max-w-[430px] p-6 sm:p-8",
      )}
    >
      {/* Title */}
      <CardHeader className={cn("p-0 text-center", mode === "signin" ? "pb-5" : "pb-4")}>
        <CardTitle className="text-center text-2xl font-bold tracking-tight text-[#0F172A]">
          {mode === "signin" ? "Sign in" : "Create your TechLearns Account"}
        </CardTitle>
      </CardHeader>

      <CardContent className={cn("p-0", mode === "signin" ? "space-y-4" : "space-y-3.5")}>
        {/* Social OAuth Buttons - Only on Sign In */}
        {mode === "signin" && (
          <SocialSignIn
            mode={GoogleAuthMode.SignIn}
            layout="stacked"
            next={redirectTo ?? searchParams.get("next") ?? undefined}
            onDraft={applyGoogleDraft}
            onError={handleGoogleError}
            onSuccess={onSuccess}
            separatorPosition="below"
          />
        )}

        {/* Sub-form components */}
        {mode === "signin" ? (
          <SignInForm
            initialEmail={initialEmail}
            isBusy={isBusy}
            onEmailChange={setInitialEmail}
            onSubmit={handleSignInSubmit}
          />
        ) : (
          <SignUpForm
            initialEmail={initialEmail}
            initialDraft={googleDraft}
            verification={verification}
            isBusy={isBusy}
            onSubmit={handleSignUpSubmit}
          />
        )}

        {/* In-place mode toggle */}
        <div className="pt-2 text-center text-xs text-neutral-700">
          {mode === "signin" ? (
            <p>
              New user?{" "}
              <button
                type="button"
                onClick={switchToSignUp}
                className="font-semibold text-[#364DD2] hover:text-[#2838A6] hover:underline"
              >
                Create an account
              </button>
            </p>
          ) : (
            <p className="text-xs text-[#475569]">
              Already have a personal or enterprise account?{" "}
              <button
                type="button"
                onClick={switchToSignIn}
                className="font-semibold text-[#364DD2] hover:text-[#5B72F0] hover:underline"
              >
                Sign In
              </button>
            </p>
          )}
        </div>

        {/* Legal disclaimer only for signin (signup has agreement checkbox in form) */}
        {mode === "signin" && (
          <p className="pt-0.5 text-center text-[11px] leading-relaxed text-[#84818A]">
            By continuing you agree to the Techlearns{" "}
            <Link href="/privacy" className="underline hover:text-neutral-800">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link href="/terms" className="underline hover:text-neutral-800">
              Terms of Service
            </Link>
            .
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function SignInCard(props: AuthCardProps) {
  return <AuthCard initialMode="signin" {...props} />;
}

