import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { StatusTone } from "./status-pill";

const SOLID: Record<StatusTone, string> = {
  info: "bg-primary",
  accent: "bg-violet-600",
  warning: "bg-orange-600",
  positive: "bg-emerald-600",
  destructive: "bg-rose-600",
  neutral: "bg-slate-500",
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

/** One headline number with its label and a solid icon disc — the stat row on overview screens. */
export function StatTile({ icon: Icon, tone = "info", value, label, hint, className }: StatTileProps) {
  return (
    <Card className={cn("flex-row items-center gap-3.5 rounded-2xl p-[18px]", className)}>
      <span className={cn("flex size-[46px] shrink-0 items-center justify-center rounded-full text-white", SOLID[tone])}>
        <Icon className="size-[18px]" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <div className="text-[22px] font-extrabold text-slate-900">{value}</div>
        <div className="text-[13px] text-slate-600">{label}</div>
        {hint && <div className="mt-0.5 text-xs font-medium text-slate-600">{hint}</div>}
      </div>
    </Card>
  );
}
