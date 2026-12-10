import Link from "next/link";
import { Clock, Code2, FileText } from "lucide-react";
import type { SubmissionItem, SubmissionKind } from "../data/types";
import type { DueTone } from "../utils/submission-format";
import { cn } from "@/lib/utils";

/** White rounded panel used by every section on the Submissions screens. */
export function Panel({
  className,
  children,
  as: Tag = "section",
  ...rest
}: React.HTMLAttributes<HTMLElement> & { as?: "section" | "div" | "aside" | "article" }) {
  return (
    <Tag className={cn("rounded-2xl border border-slate-200 bg-white", className)} {...rest}>
      {children}
    </Tag>
  );
}

export function PanelTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn("m-0 text-base font-bold text-slate-900", className)}>{children}</h2>;
}

const KIND_STYLE: Record<SubmissionKind, { box: string; Icon: typeof Code2; label: string }> = {
  lab: { box: "bg-[#F3E8FF] text-[#6D28D9]", Icon: Code2, label: "Lab" },
  assignment: { box: "bg-[#FFF1E6] text-[#C2410C]", Icon: FileText, label: "Assignment" },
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
  red: "font-bold text-[#991B1B]",
  amber: "font-bold text-[#92400E]",
  grey: "font-semibold text-slate-500",
  green: "text-[13px] font-extrabold text-[#166534]",
};

export function DueText({ text, tone }: { text: string; tone: DueTone }) {
  return (
    <div className={cn("flex items-center gap-1.5 text-xs", DUE_TONE[tone])}>
      {tone !== "green" && <Clock className="size-3.5" aria-hidden="true" />}
      {text}
    </div>
  );
}

export function AiBadge({ ai }: { ai: SubmissionItem["ai"] }) {
  if (!ai) return null;
  return (
    <span
      className={cn(
        "rounded-full px-[7px] py-0.5 font-bold",
        ai.flagged ? "bg-[#FEE2E2] text-[#991B1B]" : "bg-[#E6F7EF] text-[#166534]",
      )}
    >
      AI · {ai.label}
    </span>
  );
}

export function ProgressBar({
  pct,
  color,
  className,
  label,
}: {
  pct: number;
  color: string;
  className?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div
      className={cn("h-1.5 flex-1 overflow-hidden rounded-[3px] bg-[#EEF0F5]", className)}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className="h-1.5 rounded-[3px]" style={{ width: `${clamped}%`, background: color }} />
    </div>
  );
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
        "flex shrink-0 items-center justify-center text-[11px] font-extrabold text-white",
        size === "md" ? "size-8 rounded-[10px]" : "size-9 rounded-[10px]",
      )}
      style={{ background: color }}
      aria-hidden="true"
    >
      {label}
    </span>
  );
}

export function courseBadgeLabel(code: string): string {
  return code.replace(/^[A-Za-z]+/, "") || code;
}

const BUTTON_BASE =
  "flex h-9 items-center justify-center rounded-[10px] px-3 text-[13px] font-semibold transition-colors";

export function ActionLink({
  href,
  primary,
  children,
  className,
}: {
  href: string;
  primary: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        BUTTON_BASE,
        primary
          ? "bg-portal-theme-blue text-white hover:bg-portal-theme-blue-hover"
          : "border border-[#DCE3F5] bg-white text-portal-theme-blue hover:bg-[#F3F5FF]",
        className,
      )}
    >
      {children}
    </Link>
  );
}
