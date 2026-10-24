import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface PillTab<T extends string> {
  value: T;
  label: string;
  /** Shown as "Label (n)". */
  count?: number;
  icon?: LucideIcon;
}

interface PillTabsProps<T extends string> {
  tabs: PillTab<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}

/** A row of pill-shaped filter tabs with optional counts and icons; the active one is filled. */
export function PillTabs<T extends string>({ tabs, value, onChange, ariaLabel }: PillTabsProps<T>) {
  return (
    <div role="tablist" aria-label={ariaLabel} className="flex flex-wrap items-center gap-2">
      {tabs.map(({ value: tabValue, label, count, icon: Icon }) => {
        const active = tabValue === value;
        return (
          <button
            key={tabValue}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tabValue)}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-muted",
            )}
          >
            {Icon && <Icon className="size-4" aria-hidden="true" />}
            {label}
            {count !== undefined && ` (${count})`}
          </button>
        );
      })}
    </div>
  );
}
