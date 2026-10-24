import { cn } from "@/lib/utils";

interface Props {
  className?: string;
  /**
   * Kept for call-site compatibility with an image logo, which needs it on the one mark above the
   * fold. A text wordmark has nothing to preload, so it is accepted and ignored.
   */
  priority?: boolean;
  /** `"brand"` is the blue mark for a light surface; `"white"` is for a blue or dark one. */
  tone?: "brand" | "white";
}

/**
 * The SkillOS wordmark.
 *
 * Text rather than an image until the brand ships artwork: a typeset mark scales with its box, needs
 * no second file for the white variant, and is read by screen readers as the product name without an
 * `alt` to keep in step. Swap the body for `next/image` when `public/brand/logo.svg` arrives — the
 * props already match what that version needs.
 */
export function Logo({ className, tone = "brand" }: Props) {
  const white = tone === "white";

  return (
    <span
      className={cn(
        "inline-flex w-44 flex-col items-start leading-none",
        white ? "text-white" : "text-brand",
        className,
      )}
    >
      <span className="text-2xl font-extrabold tracking-tight">
        Skill<span className={white ? "text-white/80" : "text-foreground"}>OS</span>
      </span>
      <span
        className={cn(
          "mt-1 text-[0.625rem] font-semibold tracking-[0.2em] uppercase",
          white ? "text-white/70" : "text-muted-foreground",
        )}
      >
        by Techlearns
      </span>
    </span>
  );
}
