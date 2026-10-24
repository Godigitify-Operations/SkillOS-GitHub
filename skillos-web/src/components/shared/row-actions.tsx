"use client";

import Link from "next/link";
import { Eye, MoreVertical, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface RowActionItem {
  label: string;
  onSelect: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

interface RowActionsProps {
  viewHref: string;
  /** Omit when the viewer may not edit; the pencil is then not drawn. */
  editHref?: string;
  /** The kebab menu's entries. With none, the kebab is not drawn. */
  items?: RowActionItem[];
}

const ICON_BUTTON = "inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-muted";

/** A listing row's actions: view and edit as icon buttons, everything else in a kebab menu. */
export function RowActions({ viewHref, editHref, items = [] }: RowActionsProps) {
  return (
    <div className="flex items-center gap-1.5">
      <Link href={viewHref} aria-label="View" className={ICON_BUTTON}><Eye className="size-4" /></Link>
      {editHref && <Link href={editHref} aria-label="Edit" className={ICON_BUTTON}><Pencil className="size-4" /></Link>}
      {items.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="More actions" className={cn(ICON_BUTTON, "cursor-pointer")}>
            <MoreVertical className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-40">
            {items.map((item) => (
              <DropdownMenuItem key={item.label} variant={item.destructive ? "destructive" : "default"}
                disabled={item.disabled} onClick={item.onSelect}>
                {item.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
