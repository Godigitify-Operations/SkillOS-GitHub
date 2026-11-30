"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { FcGoogle } from "react-icons/fc";
import { FaGithub } from "react-icons/fa6";
import { cn } from "@/lib/utils";
import { HOME_PATH } from "@/lib/routes";
import { appStartGoogleAuth, appStartGitHubAuth } from "@/services/app-auth-api";
import { ErrorCode, getErrorMessage } from "@/services/errors";
import {
  GOOGLE_DRAFT_STORAGE_KEY,
  GOOGLE_RESULT_CHANNEL,
  type GoogleAuthMode,
  type GoogleRegistrationDraft,
} from "@/services/google-api";
import {
  GITHUB_DRAFT_STORAGE_KEY,
  GITHUB_RESULT_CHANNEL,
  type GitHubAuthMode,
  type GitHubRegistrationDraft,
} from "@/services/github-api";

const ERROR_COPY: Record<string, string> = {
  [ErrorCode.GoogleNotConfigured]: "Google sign-in is not configured yet.",
  [ErrorCode.GitHubNotConfigured]: "GitHub sign-in is not configured yet.",
  [ErrorCode.GoogleInvalidState]: "Google sign-in could not be verified. Please start again.",
  [ErrorCode.GitHubInvalidState]: "GitHub sign-in could not be verified. Please start again.",
  [ErrorCode.GoogleExchangeFailed]: "Google sign-in didn't complete. Please try again.",
  [ErrorCode.GitHubExchangeFailed]: "GitHub sign-in didn't complete. Please try again.",
  [ErrorCode.GoogleEmailNotVerified]: "Google has not verified your email address.",
  [ErrorCode.GitHubEmailNotVerified]: "GitHub has not verified your email address.",
  [ErrorCode.EmailAlreadyExists]: "An account already uses that email address. Sign in instead.",
  [ErrorCode.AccountInactive]: "That account is no longer active. Please contact support.",
};

interface SocialSignInProps {
  /** Which screen the button is on. Sealed into the signed state, so it cannot be changed later. */
  mode: GoogleAuthMode | GitHubAuthMode;
  /** Same-origin path to land on after a successful sign-in. Ignored on the register screen. */
  next?: string;
  /** Called when a provider verified an address that has no account yet. */
  onDraft?: (draft: GoogleRegistrationDraft | GitHubRegistrationDraft, source: "google" | "github") => void;
  /** Given a failure code and the copy for it. */
  onError?: (code: string, message: string) => void;
  /** Called after a successful sign-in. */
  onSuccess?: () => void;
  /** Position of the 'or' divider line relative to the social buttons. */
  separatorPosition?: "above" | "below" | "none";
  /** Layout arrangement: "stacked" (vertically stacked) or "row" (side by side in 2 columns). */
  layout?: "stacked" | "row";
  className?: string;
}

const POPUP_FEATURES = "popup=yes,width=520,height=640";

type ActiveProvider = "google" | "github" | null;

export function SocialSignIn({
  mode,
  next,
  onDraft,
  onError,
  onSuccess,
  separatorPosition = "above",
  layout = "stacked",
  className,
}: SocialSignInProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeProvider, setActiveProvider] = useState<ActiveProvider>(null);
  const settledRef = useRef(false);

  const report = useCallback(
    (code: string) => {
      const message = ERROR_COPY[code] ?? "We couldn't complete sign-in. Please try again.";
      if (onError) onError(code, message);
      else toast.error(message);
    },
    [onError],
  );

  // Full-page redirect fallback arrives with authError in searchParams
  const authError = searchParams.get("authError");
  useEffect(() => {
    if (!authError) return;
    report(authError);

    const url = new URL(window.location.href);
    url.searchParams.delete("authError");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [authError, report]);

  // Outcome handling via BroadcastChannel AND postMessage window fallback for both Google & GitHub
  useEffect(() => {
    function handle(raw: unknown) {
      if (settledRef.current) return;

      if (typeof raw !== "object" || raw === null) return;
      const message = raw as { source?: string; outcome?: Record<string, unknown> };
      if (
        (message.source !== "skillos-google" && message.source !== "skillos-github") ||
        !message.outcome
      ) {
        return;
      }

      settledRef.current = true;
      setActiveProvider(null);

      const outcome = message.outcome;

      // User closed consent or cancelled
      if (outcome.cancelled) return;

      // Provider returned an error
      if (typeof outcome.error === "string") {
        report(outcome.error);
        return;
      }

      // Provider returned a registration draft for new user
      if (outcome.draft) {
        const draft = outcome.draft as GoogleRegistrationDraft | GitHubRegistrationDraft;
        const source = message.source === "skillos-github" ? "github" : "google";
        if (onDraft) {
          onDraft(draft, source);
        } else {
          try {
            if (source === "github") {
              sessionStorage.setItem(GITHUB_DRAFT_STORAGE_KEY, JSON.stringify(draft));
            } else {
              sessionStorage.setItem(GOOGLE_DRAFT_STORAGE_KEY, JSON.stringify(draft));
            }
          } catch {
            // Storage disabled or full
          }
          router.push("/register");
        }
        return;
      }

      // Sign-in success
      if (outcome.signedIn) {
        onSuccess?.();
        const entry =
          typeof outcome.redirect === "string"
            ? outcome.redirect
            : next
              ? `${HOME_PATH}?${new URLSearchParams({ next })}`
              : HOME_PATH;
        router.replace(entry);
        router.refresh();
      }
    }

    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      handle(event.data);
    }

    window.addEventListener("message", onMessage);

    const googleChannel =
      typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(GOOGLE_RESULT_CHANNEL);
    if (googleChannel) googleChannel.onmessage = (event) => handle(event.data);

    const githubChannel =
      typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(GITHUB_RESULT_CHANNEL);
    if (githubChannel) githubChannel.onmessage = (event) => handle(event.data);

    return () => {
      window.removeEventListener("message", onMessage);
      googleChannel?.close();
      githubChannel?.close();
    };
  }, [next, onDraft, onSuccess, report, router]);

  useEffect(() => {
    if (!activeProvider) return;

    const timer = window.setTimeout(() => {
      if (!settledRef.current) setActiveProvider(null);
    }, 180_000);

    return () => window.clearTimeout(timer);
  }, [activeProvider]);

  async function startGoogle() {
    if (activeProvider !== null) return;

    const popup = window.open("about:blank", "skillos-google", POPUP_FEATURES);
    settledRef.current = false;
    setActiveProvider("google");

    try {
      const authorizationUrl = await appStartGoogleAuth(mode, next, popup !== null);

      if (popup) {
        popup.location.href = authorizationUrl;
      } else {
        window.location.assign(authorizationUrl);
      }
    } catch (error) {
      popup?.close();
      settledRef.current = true;
      setActiveProvider(null);

      const message = getErrorMessage(error, "We couldn't start Google sign-in. Please try again.");
      if (onError) onError(ErrorCode.GoogleNotConfigured, message);
      else toast.error(message);
    }
  }

  async function startGitHub() {
    if (activeProvider !== null) return;

    const popup = window.open("about:blank", "skillos-github", POPUP_FEATURES);
    settledRef.current = false;
    setActiveProvider("github");

    try {
      const authorizationUrl = await appStartGitHubAuth(mode, next, popup !== null);

      if (popup) {
        popup.location.href = authorizationUrl;
      } else {
        window.location.assign(authorizationUrl);
      }
    } catch (error) {
      popup?.close();
      settledRef.current = true;
      setActiveProvider(null);

      const message = getErrorMessage(error, "We couldn't start GitHub sign-in. Please try again.");
      if (onError) onError(ErrorCode.GitHubNotConfigured, message);
      else toast.error(message);
    }
  }

  const separatorNode = (
    <div className="relative my-2.5 flex items-center justify-center">
      <div className="w-full border-t border-neutral-200/90" />
      <span className="absolute bg-white px-2.5 text-xs text-[#84818A]">or</span>
    </div>
  );

  const isPending = activeProvider !== null;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {separatorPosition === "above" && separatorNode}

      <div className={layout === "row" ? "grid grid-cols-2 gap-2.5" : "flex flex-col gap-2"}>
        {/* Google Button */}
        <Button
          type="button"
          variant="outline"
          onClick={() => void startGoogle()}
          disabled={isPending}
          className="h-10 sm:h-10.5 w-full rounded-lg border border-neutral-200 bg-white font-medium text-xs sm:text-sm text-[#0F172A] shadow-none hover:bg-neutral-50 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {activeProvider === "google" ? (
            <Spinner className="size-4" />
          ) : (
            <FcGoogle className="size-4.5 shrink-0" />
          )}
          <span>Google</span>
        </Button>

        {/* GitHub Button */}
        <Button
          type="button"
          variant="outline"
          onClick={() => void startGitHub()}
          disabled={isPending}
          className="h-10 sm:h-10.5 w-full rounded-lg border border-neutral-200 bg-white font-medium text-xs sm:text-sm text-[#0F172A] shadow-none hover:bg-neutral-50 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {activeProvider === "github" ? (
            <Spinner className="size-4" />
          ) : (
            <FaGithub className="size-4.5 shrink-0 text-[#0F172A]" />
          )}
          <span>GitHub</span>
        </Button>
      </div>

      {separatorPosition === "below" && separatorNode}
    </div>
  );
}
