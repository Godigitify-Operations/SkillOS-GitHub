"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function ContestQueryErrorBanner({
  title,
  description,
  onRetry,
  isRetrying = false,
}: {
  title: string;
  description: string;
  onRetry: () => void;
  isRetrying?: boolean;
}) {
  return (
    <Alert
      variant="destructive"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[#991B1B]"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
        <div>
          <AlertTitle className="text-[13px] font-semibold text-[#991B1B]">
            {title}
          </AlertTitle>
          <AlertDescription className="text-[12px] text-[#B91C1C]">
            {description}
          </AlertDescription>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#FCA5A5] bg-white px-3.5 text-[12px] font-semibold text-[#991B1B] transition-colors hover:bg-[#FEE2E2] disabled:opacity-60"
      >
        <RotateCcw className="size-3.5" aria-hidden="true" />
        <span>{isRetrying ? "Retrying..." : "Retry"}</span>
      </button>
    </Alert>
  );
}
