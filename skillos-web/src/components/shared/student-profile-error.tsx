"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

const PROFILE_ERROR_TITLE = "Unable to load your profile";
const PROFILE_ERROR_DESCRIPTION = "We couldn't verify your account details right now. Please try again.";

interface StudentProfileErrorProps {
  onRetry: () => void;
  isRetrying?: boolean;
}

/**
 * Shown when loading the learner profile fails, preventing silent fallback to the wrong
 * student/professional experience.
 */
export function StudentProfileError({ onRetry, isRetrying = false }: StudentProfileErrorProps) {
  return (
    <div
      role="alert"
      className="mx-auto my-12 flex max-w-md flex-col items-center rounded-2xl border border-slate-200/90 bg-white p-8 text-center shadow-xs"
    >
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-500">
        <AlertCircle className="size-6" />
      </div>
      <h2 className="text-lg font-semibold text-slate-900">
        {PROFILE_ERROR_TITLE}
      </h2>
      <p className="mt-1.5 text-sm text-slate-600">
        {PROFILE_ERROR_DESCRIPTION}
      </p>
      <Button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className="mt-5 gap-2 rounded-lg bg-[#364DD2] text-white hover:bg-[#2838A6]"
      >
        <RefreshCw className={`size-4 ${isRetrying ? "animate-spin" : ""}`} />
        <span>{isRetrying ? "Retrying..." : "Try again"}</span>
      </Button>
    </div>
  );
}
