import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type StatusTone = "positive" | "neutral" | "warning" | "destructive" | "info" | "accent";

export const STATUS_TONE_STYLES: Record<StatusTone, { dot: string; pill: string }> = {
  positive: { dot: "bg-emerald-500", pill: "bg-emerald-50 text-emerald-700" },
  neutral: { dot: "bg-slate-400", pill: "bg-slate-100 text-slate-600" },
  warning: { dot: "bg-amber-500", pill: "bg-amber-50 text-amber-700" },
  destructive: { dot: "bg-rose-500", pill: "bg-rose-50 text-rose-700" },
  info: { dot: "bg-blue-500", pill: "bg-blue-50 text-blue-700" },
  /** AI and lab content — violet, distinct from the status tones. */
  accent: { dot: "bg-violet-500", pill: "bg-violet-50 text-violet-700" },
};

export interface DotPillProps {
  tone: StatusTone;
  label: ReactNode;
  /**
   * Hide the dot for a plain tinted pill — only where the word alone names the state (e.g. "Soon",
   * "AI · clear"), so colour is still never the only signal.
   */
  dot?: boolean;
  /** An icon in place of the dot, for a state that reads better as a symbol (✓ enrolled, ⏱ pending). */
  icon?: LucideIcon;
  className?: string;
}

/** A generic dotted pill. The dot and the word both carry the state, so colour is never the only signal. */
export function DotPill({ tone, label, dot = true, icon: Icon, className }: DotPillProps) {
  const style = STATUS_TONE_STYLES[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        style.pill,
        className,
      )}
    >
      {Icon ? (
        <Icon aria-hidden="true" className="size-3" />
      ) : (
        dot && <span aria-hidden="true" className={cn("size-1.5 rounded-full", style.dot)} />
      )}
      {label}
    </span>
  );
}

export type ContentStatus = "published" | "draft" | "scheduled";

const CONTENT_STATUS_MAP: Record<ContentStatus, { tone: StatusTone; label: string }> = {
  published: { tone: "positive", label: "Published" },
  draft: { tone: "neutral", label: "Draft" },
  scheduled: { tone: "warning", label: "Scheduled" },
};

export type StatusPillProps =
  | { status: ContentStatus; tone?: never; label?: never; className?: string }
  | { tone: StatusTone; label: ReactNode; status?: never; className?: string };

/**
 * A status as a dotted pill. Supports preset content statuses or explicit tone + label.
 * The dot and the word both carry the state, so colour is never the only signal.
 */
export function StatusPill(props: StatusPillProps) {
  if ("status" in props && props.status) {
    const config = CONTENT_STATUS_MAP[props.status];
    return <DotPill tone={config.tone} label={config.label} className={props.className} />;
  }
  return <DotPill tone={props.tone} label={props.label} className={props.className} />;
}

