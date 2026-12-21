"use client"

import * as React from "react"
import { Column } from "@tanstack/react-table"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { DateRangePicker } from "@/components/ui/date-picker"
import { filterValueLabel } from "@/lib/data-table-utils"
import { DataTableDateRangeFilterCompact } from "./data-table-date-range-filter"
import { DataTableFacetedFilterCompact } from "./data-table-faceted-filter"

// ============================================================================
// TYPES
// ============================================================================

export type ColumnFilterType = "text" | "number" | "select" | "multiSelect" | "date" | "dateRange" | "boolean"

export interface ColumnFilterOption {
  label: string
  value: string
  icon?: React.ComponentType<{ className?: string }>
}

export interface ColumnFilterMeta {
  filterType?: ColumnFilterType
  filterOptions?: ColumnFilterOption[]
  filterPlaceholder?: string
}

// ============================================================================
// TEXT FILTER
// ============================================================================

interface TextFilterProps<TData> {
  column: Column<TData, unknown>
  placeholder?: string
}

function TextFilter<TData>({ column, placeholder = "Filter..." }: TextFilterProps<TData>) {
  const columnFilterValue = (column.getFilterValue() as string) ?? ""
  const [value, setValue] = React.useState(columnFilterValue)

  // Sync internal state when external filter value changes (e.g., reset)
  React.useEffect(() => {
    setValue(columnFilterValue)
  }, [columnFilterValue])

  // Debounce the update to the actual column filter
  React.useEffect(() => {
    if (columnFilterValue === value) return
    const timeout = setTimeout(() => {
      column.setFilterValue(value)
    }, 300)
    return () => clearTimeout(timeout)
  }, [value, columnFilterValue, column])

  return (
    <div className="relative">
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className="h-7 text-xs py-0 pr-7"
      />
      {value && (
        <Button
          variant="ghost"
          size="sm"
          className="absolute right-0 top-0 h-7 w-7 p-0 min-w-0"
          onClick={() => {
            setValue("")
            column.setFilterValue("")
          }}
        >
          <X className="h-3 w-3" />
        </Button>
      )}
    </div>
  )
}

// ============================================================================
// NUMBER FILTER
// ============================================================================

interface NumberFilterProps<TData> {
  column: Column<TData, unknown>
  placeholder?: string
}

function NumberFilter<TData>({ column }: NumberFilterProps<TData>) {
  const columnFilterValue = column.getFilterValue() as [number?, number?] | undefined
  const [min, max] = columnFilterValue ?? [undefined, undefined]
  const [localMin, setLocalMin] = React.useState(min)
  const [localMax, setLocalMax] = React.useState(max)

  // Sync internal state when external filter value changes (e.g., reset)
  React.useEffect(() => {
    setLocalMin(min)
    setLocalMax(max)
  }, [min, max])

  // Debounce the update to the actual column filter
  React.useEffect(() => {
    if (localMin === min && localMax === max) return
    const timeout = setTimeout(() => {
      const newValue: [number?, number?] = [localMin, localMax]
      if (newValue[0] === undefined && newValue[1] === undefined) {
        column.setFilterValue(undefined)
      } else {
        column.setFilterValue(newValue)
      }
    }, 300)
    return () => clearTimeout(timeout)
  }, [localMin, localMax, min, max, column])

  return (
    <div className="flex gap-1">
      <Input
        type="number"
        value={localMin ?? ""}
        onChange={(e) => {
          setLocalMin(e.target.value ? Number(e.target.value) : undefined)
        }}
        placeholder="Min"
        className="h-7 text-xs py-0 w-24"
      />
      <Input
        type="number"
        value={localMax ?? ""}
        onChange={(e) => {
          setLocalMax(e.target.value ? Number(e.target.value) : undefined)
        }}
        placeholder="Max"
        className="h-7 text-xs py-0 w-24"
      />
    </div>
  )
}

// ============================================================================
// SELECT FILTER
// ============================================================================

interface SelectFilterProps<TData> {
  column: Column<TData, unknown>
  options: ColumnFilterOption[]
  placeholder?: string
}

function SelectFilter<TData>({ column, options, placeholder = "All" }: SelectFilterProps<TData>) {
  const rawValue = column.getFilterValue()
  const value =
    typeof rawValue === "string"
      ? rawValue
      : typeof rawValue === "number" || typeof rawValue === "boolean"
        ? String(rawValue)
        : ""
  const isFiltered = Boolean(value && value !== "" && value !== "__all__")

  const allLabel = placeholder.toLowerCase().startsWith("all")
    ? placeholder
    : `All ${placeholder}`

  const friendlyLabel = isFiltered ? filterValueLabel(value, options, "select") : undefined

  return (
    <Select
      value={value || null}
      onValueChange={(val) => column.setFilterValue(!val || val === "__all__" ? "" : val)}
    >
      <SelectTrigger
        size="sm"
        className={cn(
          "h-7 w-full text-xs py-0 px-2 font-normal justify-between bg-card hover:bg-muted/50 transition-colors",
          isFiltered
            ? "border-primary/60 text-foreground font-medium"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <SelectValue placeholder={placeholder}>
          {friendlyLabel ?? undefined}
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="start" className="min-w-[max(var(--anchor-width),12rem)] w-auto max-w-xs p-1">
        <SelectItem
          value="__all__"
          className="text-xs text-muted-foreground font-medium py-1.5"
        >
          {allLabel}
        </SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} className="text-xs py-1.5">
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// ============================================================================
// DATE FILTER (with Date Picker)
// ============================================================================

interface DateFilterProps<TData> {
  column: Column<TData, unknown>
  placeholder?: string
}

function DateFilter<TData>({ column }: DateFilterProps<TData>) {
  const value = column.getFilterValue() as { from?: Date; to?: Date } | undefined

  const handleFromChange = (date: Date | undefined) => {
    column.setFilterValue((old: { from?: Date; to?: Date } | undefined) => {
      const newValue = { ...old, from: date }
      // If both are undefined, clear the filter
      if (!newValue.from && !newValue.to) return undefined
      return newValue
    })
  }

  const handleToChange = (date: Date | undefined) => {
    column.setFilterValue((old: { from?: Date; to?: Date } | undefined) => {
      const newValue = { ...old, to: date }
      // If both are undefined, clear the filter
      if (!newValue.from && !newValue.to) return undefined
      return newValue
    })
  }

  return (
    <DateRangePicker
      from={value?.from}
      to={value?.to}
      onFromChange={handleFromChange}
      onToChange={handleToChange}
    />
  )
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

interface DataTableColumnFilterProps<TData> {
  column: Column<TData, unknown>
  filterType?: ColumnFilterType
  filterOptions?: ColumnFilterOption[]
  placeholder?: string
  showCounts?: boolean
}

export function DataTableColumnFilter<TData>({
  column,
  filterType = "text",
  filterOptions = [],
  placeholder,
  showCounts = true,
}: DataTableColumnFilterProps<TData>) {
  // Get filter metadata from column definition if available
  const meta = column.columnDef.meta as ColumnFilterMeta | undefined
  const type = filterType || meta?.filterType || "text"
  const options = filterOptions.length > 0 ? filterOptions : meta?.filterOptions || []
  const placeholderText = placeholder || meta?.filterPlaceholder

  if (!column.getCanFilter()) return null

  switch (type) {
    case "number":
      return <NumberFilter column={column} placeholder={placeholderText} />
    case "select":
      return <SelectFilter column={column} options={options} placeholder={placeholderText} />
    case "multiSelect":
      return <DataTableFacetedFilterCompact column={column} options={options} placeholder={placeholderText} showCounts={showCounts} />
    case "date":
      return <DateFilter column={column} placeholder={placeholderText} />
    case "dateRange":
      return <DataTableDateRangeFilterCompact column={column} />
    case "boolean":
      return (
        <SelectFilter
          column={column}
          options={
            options.length > 0
              ? options
              : [
                  { label: "Yes", value: "true" },
                  { label: "No", value: "false" },
                ]
          }
          placeholder={placeholderText || "All"}
        />
      )
    default:
      return <TextFilter column={column} placeholder={placeholderText} />
  }
}

// ============================================================================
// FILTER ROW COMPONENT
// ============================================================================

interface DataTableFilterRowProps<TData> {
  columns: Column<TData, unknown>[]
  columnFilterTypes?: Record<string, ColumnFilterType>
  columnFilterOptions?: Record<string, ColumnFilterOption[]>
}

export function DataTableFilterRow<TData>({
  columns,
  columnFilterTypes = {},
  columnFilterOptions = {},
}: DataTableFilterRowProps<TData>) {
  return (
    <>
      {columns.map((column) => {
        const filterType = columnFilterTypes[column.id]
        const filterOptions = columnFilterOptions[column.id]

        if (!column.getCanFilter()) {
          return <th key={column.id} className="px-2 py-1" />
        }

        return (
          <th key={column.id} className="px-2 py-1">
            <DataTableColumnFilter
              column={column}
              filterType={filterType}
              filterOptions={filterOptions}
            />
          </th>
        )
      })}
    </>
  )
}
