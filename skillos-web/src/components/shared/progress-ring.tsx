import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ProgressRingProps {
  /** 0–100; clamped. */
  value: number;
  /** Diameter in px. Ignored for layout if `className` sets a size — the SVG scales to fill. */
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  /** What the ring measures, for screen readers ("Allocated seats", "Average integrity"). */
  label: string;
  /** Centre content. Defaults to the rounded percentage in small type. */
  children?: ReactNode;
  className?: string;
}

/** A circular progress meter: one shared drawing for every ring on the site, so they all animate and read the same. */
export function ProgressRing({
  value,
  size = 34,
  strokeWidth = 3.5,
  color = "#10B981",
  trackColor = "#D1FAE5",
  label,
  children,
  className,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={className ? undefined : { width: size, height: size }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={trackColor} strokeWidth={strokeWidth} />
        {clamped > 0 && (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children ?? <span className="text-[9px] font-bold tabular-nums text-foreground">{Math.round(clamped)}%</span>}
      </div>
    </div>
  );
}
