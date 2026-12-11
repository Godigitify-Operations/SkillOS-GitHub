"use client";

import { ProgressIndicator, ProgressTrack } from "@/components/ui/progress";
import { Progress as ProgressPrimitive } from "@base-ui/react/progress";
import { cn } from "@/lib/utils";

interface ProgressBarProps {
  /** 0–100. Clamped. */
  value: number;
  /** Accessible name — what this bar measures ("Tests passed", "CS301 progress"). */
  label: string;
  /** Indicator colour when it is data, not theme — a course's accent, a pass/fail green. */
  color?: string;
  className?: string;
}

/**
 * A thin labelled bar on `ui/progress`'s track and indicator, with an optional data colour.
 * Use it for any "x% done" stripe instead of two nested divs, so every bar announces its value.
 */
export function ProgressBar({ value, label, color, className }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <ProgressPrimitive.Root value={clamped} aria-label={label} className={cn("min-w-0 flex-1", className)}>
      <ProgressTrack className="h-1.5 bg-[#EEF0F5]">
        <ProgressIndicator style={color ? { background: color } : undefined} />
      </ProgressTrack>
    </ProgressPrimitive.Root>
  );
}
