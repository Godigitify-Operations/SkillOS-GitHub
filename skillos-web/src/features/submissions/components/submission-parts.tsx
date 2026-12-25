import { Clock, Code2, FileText, Trophy } from "lucide-react";
import type { SubmissionItem, SubmissionKind } from "../data/types";
import type { DueTone } from "../utils/submission-format";
import { DotPill } from "@/components/shared/status-pill";
import { cn } from "@/lib/utils";

/**
 * Pieces that only mean something on the Submissions screens — what a lab or assignment is, when it
 * is due, which course it belongs to. Everything generic (cards, buttons, pills, progress, tables)
 * comes from `components/ui` and `components/shared`.
 */

const KIND_STYLE: Record<SubmissionKind, { box: string; Icon: typeof Code2; label: string }> = {
  lab: { box: "bg-violet-50 text-violet-700", Icon: Code2, label: "Lab" },
  assignment: { box: "bg-orange-50 text-orange-700", Icon: FileText, label: "Assignment" },
  contest: { box: "bg-indigo-50 text-[#3546CA]", Icon: Trophy, label: "Contest" },
};

export function KindIcon({ kind, size = "sm" }: { kind: SubmissionKind; size?: "sm" | "md" }) {
  const { box, Icon, label } = KIND_STYLE[kind];
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center",
        box,
        size === "sm" ? "size-7 rounded-lg" : "size-8 rounded-[9px]",
      )}
      title={label}
    >
      <Icon className={size === "sm" ? "size-3.5" : "size-[15px]"} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function kindLabel(kind: SubmissionKind): string {
  return KIND_STYLE[kind].label;
}

const DUE_TONE: Record<DueTone, string> = {
  red: "font-bold text-rose-800",
  amber: "font-bold text-amber-800",
  grey: "font-semibold text-muted-foreground",
  green: "text-[13px] font-extrabold text-emerald-800",
};

export function DueText({ text, tone }: { text: string; tone: DueTone }) {
  return (
    <div className={cn("flex items-center gap-1.5 text-xs", DUE_TONE[tone])}>
      {tone !== "green" && <Clock className="size-3.5" aria-hidden="true" />}
      {text}
    </div>
  );
}

/** The advisory AI-check result on a card: green when clear, red when flagged. */
export function AiResult({ ai }: { ai: SubmissionItem["ai"] }) {
  if (!ai) return null;
  return <DotPill tone={ai.flagged ? "destructive" : "positive"} label={`AI · ${ai.label}`} dot={false} />;
}

/** Course initials badge: "301" for CS301, "ALL" for the all-courses card. */
export function CourseBadge({
  label,
  color,
  size = "md",
}: {
  label: string;
  color: string;
  size?: "md" | "lg";
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-[10px] text-[11px] font-extrabold text-white",
        size === "md" ? "size-8" : "size-9",
      )}
      style={{ background: color }}
      aria-hidden="true"
    >
      {label}
    </span>
  );
}

export function courseBadgeLabel(code: string): string {
  if (code === "CONTESTS") return "ASM";
  return code.replace(/^[A-Za-z]+/, "") || code.slice(0, 3);
}
