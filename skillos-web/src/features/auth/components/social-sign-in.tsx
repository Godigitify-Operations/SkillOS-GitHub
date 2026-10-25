"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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
  className,
}: SocialSignInProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const settledRef = useRef(false);

  const report = useCallback(
    (code: string) => {
      const message = "We couldn't sign you in with Google. Please try again.";
      if (onError) onError(code, message);
      else toast.error(message);
    },
    [onError],
  );

  useEffect(() => {
    if (typeof window === "undefined" || !("BroadcastChannel" in window)) return;

    const channel = new BroadcastChannel(GOOGLE_RESULT_CHANNEL);
    channel.onmessage = (event: MessageEvent) => {
      const payload = event.data;
      if (!payload || typeof payload !== "object") return;

      if (payload.type === "success") {
        settledRef.current = true;
        setIsPending(false);
        onSuccess?.();
        const entry = next ? `${HOME_PATH}?${new URLSearchParams({ next })}` : HOME_PATH;
        router.replace(entry);
        router.refresh();
      } else if (payload.type === "draft") {
        settledRef.current = true;
        setIsPending(false);
        sessionStorage.setItem(GOOGLE_DRAFT_STORAGE_KEY, JSON.stringify(payload.draft));
        if (onDraft) onDraft(payload.draft);
        else router.push(`/register?from=google&next=${encodeURIComponent(next ?? "")}`);
      } else if (payload.type === "error") {
        settledRef.current = true;
        setIsPending(false);
        report(payload.code);
      }
    };

    return () => channel.close();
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
    <div className="relative my-2 flex items-center justify-center">
      <Separator className="w-full bg-neutral-200/80" />
      <span className="absolute bg-white px-3 text-xs text-[#84818A]">or</span>
    </div>
  );

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {separatorPosition === "above" && separatorNode}

      {/* Google Button */}
      <Button
        type="button"
        variant="outline"
        onClick={() => void start()}
        disabled={isPending}
        className="h-11 w-full rounded-lg border border-neutral-200 bg-white font-normal text-xs sm:text-sm text-[#202020] shadow-none hover:bg-neutral-50 flex items-center justify-center gap-2.5 transition-colors"
      >
        {isPending ? <Spinner className="size-4" /> : <FcGoogle className="size-4.5 shrink-0" />}
        <span>Google</span>
      </Button>

      {/* GitHub Button */}
      <Button
        type="button"
        variant="outline"
        onClick={() => comingSoon("GitHub sign-in")}
        className="h-11 w-full rounded-lg border border-neutral-200 bg-white font-normal text-xs sm:text-sm text-[#202020] shadow-none hover:bg-neutral-50 flex items-center justify-center gap-2.5 transition-colors"
      >
        <FaGithub className="size-4.5 shrink-0 text-neutral-900" />
        <span>GitHub</span>
      </Button>

      {separatorPosition === "below" && separatorNode}
    </div>
  );
}
