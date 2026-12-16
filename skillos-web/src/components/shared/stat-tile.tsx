import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { StatusTone } from "./status-pill";

const SOLID_BADGE: Record<StatusTone, string> = {
  info: "bg-primary text-white",
  accent: "bg-violet-600 text-white",
  warning: "bg-orange-600 text-white",
  positive: "bg-emerald-600 text-white",
  destructive: "bg-rose-600 text-white",
  neutral: "bg-slate-500 text-white",
};

interface StatTileProps {
  icon: LucideIcon;
  tone?: StatusTone;
  value: ReactNode;
  label: ReactNode;
  /** A short secondary line under the label — a delta or context ("+3 this month"). */
  hint?: ReactNode;
  className?: string;
}

/** One headline number with its label and a solid circular icon disc on the left — matching the Institute Admin overview cards. */
export function StatTile({ icon: Icon, tone = "info", value, label, hint, className }: StatTileProps) {
  return (
    <Card
      className={cn(
        "flex-row items-center gap-4 rounded-2xl border border-border/70 bg-card px-5 py-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md",
        className,
      )}
    >
      <span
        className={cn(
          "flex size-[52px] shrink-0 items-center justify-center rounded-full shadow-xs",
          SOLID_BADGE[tone],
        )}
      >
        <Icon className="size-[22px]" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[24px] font-extrabold leading-tight tracking-tight text-foreground tabular-nums">
          {value}
        </div>
        <div className="mt-0.5 truncate text-[13.5px] font-medium text-muted-foreground">{label}</div>
        {hint && <div className="mt-0.5 truncate text-xs font-medium text-muted-foreground/85">{hint}</div>}
      </div>
    </Card>
  );
}
