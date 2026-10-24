"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface FilterChipOption {
  value: string;
  label: string;
}

interface Props {
  label: string;
  options: readonly FilterChipOption[];
  /** The ticked values. Controlled — this component holds no state of its own. */
  selected: readonly string[];
  onToggle: (value: string) => void;
  className?: string;
  /** Whether to render an inline search bar at the top of the dropdown. */
  searchable?: boolean;
  searchPlaceholder?: string;
}

export function FilterChip({
  label,
  options,
  selected,
  onToggle,
  className,
  searchable = false,
  searchPlaceholder,
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const count = selected.length;
  const active = count > 0;

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      // Pin selected options to top when not searching
      return [...options].sort((a, b) => {
        const aSel = selected.includes(a.value);
        const bSel = selected.includes(b.value);
        if (aSel && !bSel) return -1;
        if (!aSel && bSel) return 1;
        return 0;
      });
    }
    return options.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [options, search, selected]);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setSearch("");
    }
  };

  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger
        className={cn(
          "group/chip inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-ring/50",
          active
            ? "border-brand bg-brand-tint text-brand shadow-2xs font-bold"
            : "border-input bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
          className,
        )}
        aria-label={active ? `${label}, ${count} selected` : label}
      >
        <span>{label}</span>
        {active && (
          <span
            aria-hidden="true"
            className="grid size-4.5 place-items-center rounded-full bg-brand text-[0.6875rem] font-bold text-white tabular-nums"
          >
            {count}
          </span>
        )}
        <ChevronDown className="size-3.5 opacity-70 transition-transform group-data-[popup-open]/chip:rotate-180" />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        sideOffset={6}
        className={cn(
          "p-1.5 shadow-lg ring-1 ring-border/80 rounded-xl",
          searchable ? "w-64" : "w-56",
        )}
      >
        {searchable && (
          <div
            className="mb-1 border-b border-border/60 pb-1.5 px-0.5"
            onKeyDown={(e) => {
              if (e.key !== "Escape") e.stopPropagation();
            }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Escape") e.stopPropagation();
                }}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                placeholder={searchPlaceholder ?? `Search ${label.toLowerCase()}...`}
                className="h-7.5 w-full rounded-lg border border-input bg-background pl-8 pr-7 text-xs text-foreground placeholder:text-muted-foreground shadow-2xs focus:outline-none focus-visible:ring-1 focus-visible:ring-brand"
              />
              {search && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSearch("");
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        <div className={cn(searchable && "max-h-56 overflow-y-auto [scrollbar-width:thin] pr-0.5")}>
          {filteredOptions.length === 0 ? (
            <p className="py-3 text-center text-xs text-muted-foreground">No matches found</p>
          ) : (
            filteredOptions.map((option) => {
              const isChecked = selected.includes(option.value);
              const match = option.label.match(/^(.*?)(?:\s*\((\d+)\))?$/);
              const name = match && match[2] !== undefined ? match[1] : option.label;
              const facetCount = match && match[2] !== undefined ? match[2] : null;

              return (
                <DropdownMenuCheckboxItem
                  key={option.value}
                  checked={isChecked}
                  onCheckedChange={() => onToggle(option.value)}
                  className="py-1.5 pl-2 pr-8 text-xs flex items-center justify-between cursor-pointer rounded-md hover:bg-muted/60 data-[state=checked]:bg-brand-tint/60 data-[state=checked]:text-brand font-normal data-[state=checked]:font-semibold"
                >
                  <span className="truncate mr-2">{name}</span>
                  {facetCount && (
                    <span className="shrink-0 text-[0.6875rem] font-semibold text-muted-foreground tabular-nums">
                      ({facetCount})
                    </span>
                  )}
                </DropdownMenuCheckboxItem>
              );
            })
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
