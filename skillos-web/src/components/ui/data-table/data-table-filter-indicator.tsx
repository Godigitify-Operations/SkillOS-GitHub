"use client"

import * as React from "react"
import { X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useDataTableContext } from "./data-table-context"
import { filterValueLabel, humanizeColumnId } from "@/lib/data-table-utils"
import { cn } from "@/lib/utils"
import type { ColumnFilterOption } from "./data-table-column-filter"

export interface DataTableFilterIndicatorProps {
  className?: string
}

function FilterClearButton({ ariaLabel, onClear }: { ariaLabel: string; onClear: () => void }) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      className="ml-0.5 rounded-sm opacity-70 hover:opacity-100 focus:outline-none focus:ring-1 focus:ring-ring"
      onPointerDown={(e) => {
        e.stopPropagation()
      }}
      onClick={(e) => {
        e.stopPropagation()
        e.preventDefault()
        onClear()
      }}
    >
      <X className="h-3 w-3" />
    </button>
  )
}

export function DataTableFilterIndicator({ className }: DataTableFilterIndicatorProps = {}) {
  const { table, globalFilter, setGlobalFilter, searchColumn, columnLabels, columnFilterConfig } =
    useDataTableContext()
  const columnFilters = table.getState().columnFilters

  const hasGlobalFilter = !!globalFilter && globalFilter.length > 0
  // Column filters that are NOT the searchColumn (those are rendered as "Search" badge separately)
  const columnOnlyFilters = columnFilters.filter((f) => f.id !== searchColumn)
  // searchColumn filter entry (if using searchColumn mode)
  const searchColumnFilter = searchColumn ? columnFilters.find((f) => f.id === searchColumn) : undefined

  // Only count filters whose values would produce visible badges
  const hasNonEmptyValue = (v: unknown): boolean => {
    if (v === null || v === undefined) return false
    if (typeof v === "string") return v.length > 0 && v !== "__all__"
    if (Array.isArray(v)) {
      if (v.length === 0) return false
      return v.some((item) => item !== undefined && item !== null && item !== "" && item !== "__all__")
    }
    return true
  }

  const hasSearchColumnFilter = !!searchColumnFilter && hasNonEmptyValue(searchColumnFilter.value)
  const visibleColumnFilters = columnOnlyFilters.filter((f) => hasNonEmptyValue(f.value))

  const hasAnyFilter = hasGlobalFilter || hasSearchColumnFilter || visibleColumnFilters.length > 0

  if (!hasAnyFilter) return null

  const resolveColumnLabel = (columnId: string): string => {
    if (columnLabels?.[columnId]) return columnLabels[columnId]
    const col = table.getColumn(columnId)
    if (col) {
      const header = col.columnDef.header
      if (typeof header === "string") return header
    }
    return humanizeColumnId(columnId)
  }

  const clearGlobalFilter = () => {
    setGlobalFilter?.("")
  }

  const clearSearchColumnFilter = () => {
    if (searchColumn) {
      table.getColumn(searchColumn)?.setFilterValue(undefined)
    }
  }

  const clearColumnFilter = (columnId: string) => {
    table.getColumn(columnId)?.setFilterValue(undefined)
  }

  const clearAllFilters = () => {
    setGlobalFilter?.("")
    table.resetColumnFilters()
  }

  return (
    <div
      data-testid="filter-indicator"
      className={cn("flex flex-wrap items-center gap-2 text-sm text-muted-foreground", className)}
    >
      {/* Global filter badge */}
      {hasGlobalFilter && (
        <Badge variant="secondary" className="gap-1 font-normal">
          Search: &ldquo;{globalFilter}&rdquo;
          <FilterClearButton ariaLabel="Clear search filter" onClear={clearGlobalFilter} />
        </Badge>
      )}

      {/* searchColumn mode — renders as a "Search" badge */}
      {hasSearchColumnFilter && (
        <Badge variant="secondary" className="gap-1 font-normal">
          Search: &ldquo;{filterValueLabel(searchColumnFilter!.value)}&rdquo;
          <FilterClearButton ariaLabel="Clear search filter" onClear={clearSearchColumnFilter} />
        </Badge>
      )}

      {/* Other column filter badges */}
      {visibleColumnFilters.map((filter) => {
        const col = table.getColumn(filter.id)
        const meta = col?.columnDef.meta as {
          filterOptions?: ColumnFilterOption[]
          filterType?: string
        } | undefined
        const config = columnFilterConfig?.[filter.id]
        const filterType = config?.type ?? meta?.filterType
        const options = config?.options ?? meta?.filterOptions

        const displayValue = filterValueLabel(filter.value, options, filterType)
        if (!displayValue) return null

        const label = resolveColumnLabel(filter.id)
        return (
          <Badge key={filter.id} variant="secondary" className="gap-1 font-normal">
            {label}: {displayValue}
            <FilterClearButton
              ariaLabel={`Clear ${label} filter`}
              onClear={() => clearColumnFilter(filter.id)}
            />
          </Badge>
        )
      })}

      {/* Clear all */}
      <Button
        variant="ghost"
        size="sm"
        className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
        onClick={clearAllFilters}
      >
        Clear all
      </Button>
    </div>
  )
}
