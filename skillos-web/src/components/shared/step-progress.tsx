import { cn } from "@/lib/utils";

/**
 * A segmented "step n of m" bar with its own caption — for any wizard.
 *
 * Rendered as a real `<progress>`-equivalent rather than coloured divs: `role="progressbar"` with
 * the aria value attributes is what makes a screen reader announce "step 1 of 2" at all. The caption
 * below is `aria-hidden` because it would otherwise be read a second time, immediately after the
 * same words from the bar.
 *
 * Segments, not one continuous fill, because the design draws two: a half-filled bar says "halfway
 * through something" while two segments say "two things, one done", which is the more useful shape
 * when the second step is much longer than the first. That is also why this is not built on
 * `ui/progress.tsx` — shadcn's progress is a single track with a percentage indicator, and a
 * three-segment version of it is a different component, not a restyle.
 */

interface Props {
  current: number;
  total: number;
  /** Leads the caption and the announced text — "PROFILE · STEP 1 OF 2". */
  label?: string;
  className?: string;
}

export function StepProgress({ current, total, label = "Step", className }: Props) {
  return (
    <div className={cn("flex flex-col items-end gap-2", className)}>
      <div
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={current}
        aria-valuetext={`${label} step ${current} of ${total}`}
        className="flex w-full max-w-[17rem] gap-1.5"
      >
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors duration-300",
              index < current ? "bg-primary" : "bg-primary/15",
            )}
          />
        ))}
      </div>

      <p
        aria-hidden="true"
        className="text-[0.6875rem] font-bold tracking-[0.09em] text-primary uppercase"
      >
        {label} · Step {current} of {total}
      </p>
    </div>
  );
}
