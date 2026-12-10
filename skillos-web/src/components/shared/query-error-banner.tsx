"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface QueryErrorBannerProps {
  title: string;
  description: string;
  onRetry: () => void;
  isRetrying?: boolean;
}

/**
 * An inline, one-line failure notice with a retry — for a section that failed while the rest of the
 * page still works. When the whole screen has nothing to show, use `QueryErrorState` instead.
 */
export function QueryErrorBanner({ title, description, onRetry, isRetrying = false }: QueryErrorBannerProps) {
  return (
    <Alert
      variant="destructive"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[#991B1B]"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
        <div>
          <AlertTitle className="text-[13px] font-semibold text-[#991B1B]">{title}</AlertTitle>
          <AlertDescription className="text-[12px] text-[#B91C1C]">{description}</AlertDescription>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={onRetry}
        disabled={isRetrying}
        className="rounded-full border-[#FCA5A5] text-[#991B1B] hover:bg-[#FEE2E2] hover:text-[#991B1B]"
      >
        <RotateCcw aria-hidden="true" />
        {isRetrying ? "Retrying…" : "Retry"}
      </Button>
    </Alert>
  );
}
