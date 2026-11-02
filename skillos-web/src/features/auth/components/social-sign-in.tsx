"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { FcGoogle } from "react-icons/fc";
import { FaGithub } from "react-icons/fa6";
import { cn } from "@/lib/utils";
import { HOME_PATH } from "@/lib/routes";
import { appStartGoogleAuth } from "@/services/app-auth-api";
import { ErrorCode, getErrorMessage } from "@/services/errors";
import {
  GOOGLE_DRAFT_STORAGE_KEY,
  GOOGLE_RESULT_CHANNEL,
  type GoogleAuthMode,
  type GoogleRegistrationDraft,
} from "@/services/google-api";
import { comingSoon } from "../constants";

const ERROR_COPY: Record<string, string> = {
  [ErrorCode.GoogleNotConfigured]: "Google sign-in is not configured yet.",
  [ErrorCode.GoogleExchangeFailed]: "Google sign-in didn't complete. Please try again.",
  [ErrorCode.EmailAlreadyExists]: "An account already uses that email address. Sign in instead.",
  [ErrorCode.AccountInactive]: "That account is no longer active. Please contact support.",
};

interface SocialSignInProps {
  /** Which screen the button is on. Sealed into the signed state, so it cannot be changed later. */
  mode: GoogleAuthMode;
  /** Same-origin path to land on after a successful sign-in. Ignored on the register screen. */
  next?: string;
  /** Called when Google verified an address that has no account yet. */
  onDraft?: (draft: GoogleRegistrationDraft) => void;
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
  const [isPending, setIsPending] = useState(false);
  const settledRef = useRef(false);

  const report = useCallback(
    (code: string) => {
      const message = ERROR_COPY[code] ?? "We couldn't complete your Google sign-in. Please try again.";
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

  // Robust outcome handling via BroadcastChannel AND postMessage window fallback
  useEffect(() => {
    function handle(raw: unknown) {
      if (settledRef.current) return;

      if (typeof raw !== "object" || raw === null) return;
      const message = raw as { source?: string; outcome?: Record<string, unknown> };
      if (message.source !== "skillos-google" || !message.outcome) return;

      settledRef.current = true;
      setIsPending(false);

      const outcome = message.outcome;

      // User closed Google consent or cancelled
      if (outcome.cancelled) return;

      // Google returned an error
      if (typeof outcome.error === "string") {
        report(outcome.error);
        return;
      }

      // Google returned a registration draft for new user
      if (outcome.draft) {
        const draft = outcome.draft as GoogleRegistrationDraft;
        if (onDraft) {
          onDraft(draft);
        } else {
          try {
            sessionStorage.setItem(GOOGLE_DRAFT_STORAGE_KEY, JSON.stringify(draft));
          } catch {
            // Storage disabled or full
          }
          router.push("/register");
        }
        return;
      }

      // Google sign in success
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

    const channel =
      typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(GOOGLE_RESULT_CHANNEL);
    if (channel) channel.onmessage = (event) => handle(event.data);

    return () => {
      window.removeEventListener("message", onMessage);
      channel?.close();
    };
  }, [next, onDraft, onSuccess, report, router]);

  useEffect(() => {
    if (!isPending) return;

    const timer = window.setTimeout(() => {
      if (!settledRef.current) setIsPending(false);
    }, 180_000);

    return () => window.clearTimeout(timer);
  }, [isPending]);

  async function start() {
    if (isPending) return;

    const popup = window.open("about:blank", "skillos-google", POPUP_FEATURES);
    settledRef.current = false;
    setIsPending(true);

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
      setIsPending(false);

      const message = getErrorMessage(error, "We couldn't start Google sign-in. Please try again.");
      if (onError) onError(ErrorCode.GoogleNotConfigured, message);
      else toast.error(message);
    }
  }

  const separatorNode = (
    <div className="relative my-2.5 flex items-center justify-center">
      <div className="w-full border-t border-neutral-200/90" />
      <span className="absolute bg-white px-2.5 text-xs text-[#84818A]">or</span>
    </div>
  );

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {separatorPosition === "above" && separatorNode}

      <div className={layout === "row" ? "grid grid-cols-2 gap-2.5" : "flex flex-col gap-2"}>
        {/* Google Button */}
        <Button
          type="button"
          variant="outline"
          onClick={() => void start()}
          disabled={isPending}
          className="h-10 sm:h-10.5 w-full rounded-lg border border-neutral-200 bg-white font-medium text-xs sm:text-sm text-[#0F172A] shadow-none hover:bg-neutral-50 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {isPending ? <Spinner className="size-4" /> : <FcGoogle className="size-4.5 shrink-0" />}
          <span>Google</span>
        </Button>

        {/* GitHub Button */}
        <Button
          type="button"
          variant="outline"
          onClick={() => comingSoon("GitHub sign-in")}
          className="h-10 sm:h-10.5 w-full rounded-lg border border-neutral-200 bg-white font-medium text-xs sm:text-sm text-[#0F172A] shadow-none hover:bg-neutral-50 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <FaGithub className="size-4.5 shrink-0 text-[#0F172A]" />
          <span>GitHub</span>
        </Button>
      </div>

      {separatorPosition === "below" && separatorNode}
    </div>
  );
}
