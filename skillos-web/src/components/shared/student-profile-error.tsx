"use client";

import { QueryErrorState } from "./query-error-state";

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
    <QueryErrorState
      what="your profile"
      description="We couldn't verify your account details right now. Please try again."
      onRetry={onRetry}
      isRetrying={isRetrying}
      className="mx-auto my-12 max-w-md"
    />
  );
}
