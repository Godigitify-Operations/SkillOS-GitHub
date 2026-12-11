import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { STATUS_TONE_STYLES, type StatusTone } from "./status-pill";

const SIZES = {
  sm: "size-9 rounded-[10px] [&_svg]:size-[18px]",
  md: "size-11 rounded-xl [&_svg]:size-5",
} as const;

interface IconTileProps {
  icon: LucideIcon;
  tone?: StatusTone;
  size?: keyof typeof SIZES;
  /** Read by screen readers; leave out when the row's text already says what the icon shows. */
  label?: string;
  className?: string;
}

/** A tinted rounded square holding an icon — the leading marker on list rows (lesson, lab, file…). */
export function IconTile({ icon: Icon, tone = "info", size = "sm", label, className }: IconTileProps) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center",
        STATUS_TONE_STYLES[tone].pill,
        SIZES[size],
        className,
      )}
    >
      <Icon aria-hidden="true" />
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}
