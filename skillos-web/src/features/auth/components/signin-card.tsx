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
import { HOME_PATH, ONBOARDING_PATH } from "@/lib/routes";
import { appLogin } from "@/services/app-auth-api";
import { appRegister } from "@/services/app-registration-api";
import { ErrorCode, getErrorMessage, isApiError } from "@/services/errors";
import {
  GOOGLE_DRAFT_STORAGE_KEY,
  GoogleAuthMode,
  type GoogleRegistrationDraft,
} from "@/services/google-api";
import {
  GITHUB_DRAFT_STORAGE_KEY,
  type GitHubRegistrationDraft,
} from "@/services/github-api";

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
 * - Dynamic card width: original max-w-[430px] for signin, wide max-w-[500px] for signup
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
  const [socialDraft, setSocialDraft] = useState<GoogleRegistrationDraft | GitHubRegistrationDraft | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isNavigating, startNavigating] = useTransition();

  // Modular email verification hook
  const verification = useEmailVerification({
    onAccountExists: (message) => {
      toast.error(message, {
        description: "Sign in with your password, or register with a different address.",
        action: {
          label: "Sign in",
          onClick: () => {
            setMode("signin");
            if (onModeChange) {
              onModeChange("signin");
            } else {
              router.replace("/auth?mode=signin", { scroll: false });
            }
          },
        },
      });
    },
  });

  const isBusy = isSubmitting || isNavigating;

  // Toggle modes and sync URL
  const switchToSignUp = useCallback(() => {
    setMode("signup");
    if (onModeChange) {
      onModeChange("signup");
    } else {
      router.replace("/auth?mode=signup", { scroll: false });
    }
  }, [onModeChange, router]);

  const switchToSignIn = useCallback(() => {
    setMode("signin");
    if (onModeChange) {
      onModeChange("signin");
    } else {
      router.replace("/auth?mode=signin", { scroll: false });
    }
  }, [onModeChange, router]);

  // Social OAuth draft handler (Google & GitHub)
  const applySocialDraft = useCallback(
    (draft: GoogleRegistrationDraft | GitHubRegistrationDraft, source: "google" | "github") => {
      setMode("signup");
      setSocialDraft(draft);
      verification.setProof({
        token: draft.emailVerificationToken,
        destination: normalizeEmail(draft.email),
        source,
      });
    },
    [verification],
  );

  // Check stored OAuth draft on mount
  const hasReadStoredDraft = useRef(false);
  useEffect(() => {
    if (hasReadStoredDraft.current) return;
    hasReadStoredDraft.current = true;

    let raw: string | null = null;
    let source: "google" | "github" = "google";
    try {
      const githubRaw = sessionStorage.getItem(GITHUB_DRAFT_STORAGE_KEY);
      const googleRaw = sessionStorage.getItem(GOOGLE_DRAFT_STORAGE_KEY);
      sessionStorage.removeItem(GOOGLE_DRAFT_STORAGE_KEY);
      sessionStorage.removeItem(GITHUB_DRAFT_STORAGE_KEY);
      if (githubRaw) {
        raw = githubRaw;
        source = "github";
      } else if (googleRaw) {
        raw = googleRaw;
        source = "google";
      }
    } catch {
      return;
    }
    if (!raw) return;

    try {
      const draft = JSON.parse(raw) as GoogleRegistrationDraft | GitHubRegistrationDraft;
      if (draft?.email && draft.emailVerificationToken) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot read of external sessionStorage draft
        applySocialDraft(draft, source);
      }
    } catch {
      // Malformed draft
    }
  }, [applySocialDraft]);

  const handleGoogleError = useCallback(
    (code: string, message: string) => {
      if (mode === "signup" && code === ErrorCode.EmailAlreadyExists) {
        toast.error(message, {
          description: "Sign in with your existing account or use a different email.",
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
      const fullName = values.fullName || `${values.firstName} ${values.lastName}`.trim();
      const phonePayload = values.phone && values.phone.trim() !== ""
        ? values.phone.trim()
        : undefined;

      await appRegister({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        fullName,
        email: values.email.trim(),
        phone: values.phone.trim(),
        password: values.password,
        agreeTerms: values.agreeTerms,
        emailVerificationToken: verification.proof.token,
      });

      const next = redirectTo ? null : searchParams.get("next");
      const entry =
        redirectTo ?? (next ? `${HOME_PATH}?${new URLSearchParams({ next })}` : ONBOARDING_PATH);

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
          error.code === ErrorCode.UserNameAlreadyExists ||
          error.isConflict
        ) {
          const accountExistsMessage = "An account already exists with this email address.";
          form.setError("email", { message: accountExistsMessage });
          form.setFocus("email");
          toast.error(accountExistsMessage, {
            description: "Sign in with your existing account or use a different email.",
            duration: 8000,
            action: {
              label: "Sign in",
              onClick: () => {
                setMode("signin");
                if (onModeChange) {
                  onModeChange("signin");
                } else {
                  router.replace("/auth?mode=signin", { scroll: false });
                }
              },
            },
          });
          return;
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
        "w-full transition-[max-width,padding] duration-200 border-0 ring-0 shadow-none bg-transparent px-2 sm:px-4 py-0",
        mode === "signup" ? "max-w-[530px]" : "max-w-[400px] sm:max-w-[420px]",
      )}
    >
      {/* Title */}
      <CardHeader className={cn("p-0 text-center", mode === "signin" ? "pb-4" : "pb-2")}>
        <CardTitle className="text-xl sm:text-[25px] font-bold tracking-tight text-[#0F172A] text-center leading-tight">
          {mode === "signin" ? (
            <span>
              Sign in to <span className="text-[#3148D0]">SkillOS</span>
            </span>
          ) : (
            <span>
              Join SkillOS to unlock the{" "}
              <span className="text-[#3148D0]">next step</span>
            </span>
          )}
        </CardTitle>
        <p className="mt-0.5 text-center text-xs text-[#64748B] whitespace-normal">
          {mode === "signin"
            ? "Welcome back! Please enter your details to continue."
            : "Create your account to get started and set up your account in just a few steps."}
        </p>
      </CardHeader>

      <CardContent className={cn("p-0", mode === "signup" ? "space-y-2.5 sm:space-y-3" : "space-y-3.5")}>
        {/* Social OAuth Buttons (Google & GitHub) */}
        <SocialSignIn
          mode={mode === "signin" ? GoogleAuthMode.SignIn : GoogleAuthMode.Register}
          layout={mode === "signin" ? "stacked" : "row"}
          next={redirectTo ?? searchParams.get("next") ?? undefined}
          onDraft={applySocialDraft}
          onError={handleGoogleError}
          onSuccess={onSuccess}
          separatorPosition="below"
        />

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
            initialDraft={socialDraft}
            verification={verification}
            isBusy={isBusy}
            onSubmit={handleSignUpSubmit}
            onBack={switchToSignIn}
          />
        )}

        {/* In-place mode toggle (only for signin, since signup has dedicated Go back button) */}
        {mode === "signin" && (
          <div className="pt-1.5 text-center text-xs text-neutral-700">
            <p className="text-[13px] text-[#202020]">
              New user?{" "}
              <button
                type="button"
                onClick={switchToSignUp}
                className="font-semibold text-[#364DD2] hover:text-[#2838A6] hover:underline"
              >
                Create an account
              </button>
            </p>
          </div>
        )}

        {/* Legal disclaimer only for signin (signup has agreement checkbox in form) */}
        {mode === "signin" && (
          <p className="pt-1 text-center text-xs leading-relaxed text-[#84818A]">
            By continuing you agree to the SkillOS{" "}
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

