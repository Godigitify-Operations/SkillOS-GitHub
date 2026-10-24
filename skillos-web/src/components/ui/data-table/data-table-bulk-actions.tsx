"use client"

import * as React from "react"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export interface BulkAction<TData> {
  id: string
  label: string
  icon?: React.ReactNode
  onClick: (selectedRows: TData[]) => void
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link"
  disabled?: boolean
}

interface DataTableBulkActionsProps<TData> {
  selectedRows: TData[]
  actions: BulkAction<TData>[]
  onClearSelection: () => void
  className?: string
}

export function DataTableBulkActions<TData>({
  selectedRows,
  actions,
  onClearSelection,
  className,
}: DataTableBulkActionsProps<TData>) {
  const count = selectedRows.length

  if (count === 0) return null

  return (
    <div
      className={cn(
        "fixed bottom-6 left-1/2 -translate-x-1/2 z-50",
        "flex items-center gap-2 px-4 py-2.5",
        "bg-card border border-border rounded-xl shadow-lg",
        "animate-in slide-in-from-bottom-4 fade-in-0 duration-200",
        className
      )}
    >
      {/* Selection count */}
      <div className="flex items-center gap-2 pr-3 border-r">
        <span className="text-sm font-medium" aria-live="polite">
          {count} selected
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 p-0 hover:bg-muted"
          onClick={onClearSelection}
        >
          <X className="h-3.5 w-3.5" />
          <span className="sr-only">Clear selection</span>
        </Button>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-1.5">
        {actions.map((action) => (
          <Button
            key={action.id}
            variant={action.variant || "secondary"}
            size="sm"
            className="h-8"
            onClick={() => action.onClick(selectedRows)}
            disabled={action.disabled}
          >
            {action.icon && <span className="mr-1.5">{action.icon}</span>}
            {action.label}
          </Button>
        ))}
      </div>
    </div>
  )
}
