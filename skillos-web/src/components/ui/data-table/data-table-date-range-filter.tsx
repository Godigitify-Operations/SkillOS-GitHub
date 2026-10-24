"use client"

import * as React from "react"
import { Column } from "@tanstack/react-table"
import { format, subDays, subMonths, startOfMonth, endOfMonth, startOfYear, endOfYear } from "date-fns"
import { Calendar as CalendarIcon, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

// ============================================================================
// TYPES
// ============================================================================

export interface DateRangeValue {
  from?: Date
  to?: Date
}

export interface DateRangePreset {
  label: string
  getValue: () => DateRangeValue
}

// ============================================================================
// DEFAULT PRESETS
// ============================================================================

const defaultPresets: DateRangePreset[] = [
  {
    label: "Today",
    getValue: () => ({ from: new Date(), to: new Date() }),
  },
  {
    label: "Yesterday",
    getValue: () => {
      const yesterday = subDays(new Date(), 1)
      return { from: yesterday, to: yesterday }
    },
  },
  {
    label: "Last 7 Days",
    getValue: () => ({ from: subDays(new Date(), 7), to: new Date() }),
  },
  {
    label: "Last 30 Days",
    getValue: () => ({ from: subDays(new Date(), 30), to: new Date() }),
  },
  {
    label: "This Month",
    getValue: () => ({
      from: startOfMonth(new Date()),
      to: endOfMonth(new Date()),
    }),
  },
  {
    label: "Last Month",
    getValue: () => {
      const lastMonth = subMonths(new Date(), 1)
      return {
        from: startOfMonth(lastMonth),
        to: endOfMonth(lastMonth),
      }
    },
  },
  {
    label: "This Year",
    getValue: () => ({
      from: startOfYear(new Date()),
      to: endOfYear(new Date()),
    }),
  },
]

// The calendar's dropdown range of navigable months — 20 years back, 10 years
// forward. `react-day-picker`'s `captionLayout="dropdown"` wants `startMonth`/
// `endMonth` as `Date`s (its v9+ replacement for the old numeric `fromYear`/`toYear`).
const CALENDAR_START_MONTH = new Date(new Date().getFullYear() - 20, 0)
const CALENDAR_END_MONTH = new Date(new Date().getFullYear() + 10, 11)

// ============================================================================
// COMPONENT
// ============================================================================

interface DataTableDateRangeFilterProps<TData> {
  column: Column<TData, unknown>
  presets?: DateRangePreset[]
  showPresets?: boolean
}

export function DataTableDateRangeFilter<TData>({
  column,
  presets = defaultPresets,
  showPresets = true,
}: DataTableDateRangeFilterProps<TData>) {
  const value = column.getFilterValue() as DateRangeValue | undefined
  const [open, setOpen] = React.useState(false)
  const [tempRange, setTempRange] = React.useState<DateRangeValue | undefined>(value)

  // Sync temp range with filter value when it changes externally
  React.useEffect(() => {
    setTempRange(value)
  }, [value])

  const handlePresetSelect = (preset: DateRangePreset) => {
    const range = preset.getValue()
    setTempRange(range)
    column.setFilterValue(range)
    setOpen(false)
  }

  const handleFromChange = (date: Date | undefined) => {
    const newRange = { ...tempRange, from: date }
    setTempRange(newRange)
  }

  const handleToChange = (date: Date | undefined) => {
    const newRange = { ...tempRange, to: date }
    setTempRange(newRange)
  }

  const handleApply = () => {
    // Only set filter if both dates are selected or clear if neither
    if (tempRange?.from || tempRange?.to) {
      column.setFilterValue(tempRange)
    } else {
      column.setFilterValue(undefined)
    }
    setOpen(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    setTempRange(undefined)
    column.setFilterValue(undefined)
  }

  const formatRange = (range: DateRangeValue | undefined) => {
    if (!range?.from && !range?.to) return null
    if (range.from && range.to) {
      return `${format(range.from, "MM/dd/yy")} – ${format(range.to, "MM/dd/yy")}`
    }
    if (range.from) return `From ${format(range.from, "MM/dd/yy")}`
    if (range.to) return `Until ${format(range.to, "MM/dd/yy")}`
    return null
  }

  const rangeText = formatRange(value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className={cn(
              "h-7 justify-start text-left font-normal text-xs px-2 py-0 min-w-0",
              !rangeText && "text-muted-foreground"
            )}
          />
        }
      >
        <CalendarIcon className="mr-1 h-3 w-3" />
        <span className="truncate">{rangeText || "Date range"}</span>
        {rangeText && (
          <X
            className="ml-auto h-3 w-3 opacity-50 hover:opacity-100"
            onClick={handleClear}
          />
        )}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="flex">
          {/* Preset buttons */}
          {showPresets && presets.length > 0 && (
            <div className="flex flex-col gap-1 p-3 border-r">
              <div className="text-xs font-medium text-muted-foreground mb-1">Quick select</div>
              {presets.map((preset) => (
                <Button
                  key={preset.label}
                  variant="ghost"
                  size="sm"
                  className="justify-start text-xs h-7"
                  onClick={() => handlePresetSelect(preset)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          )}

          {/* Calendar section */}
          <div className="p-3">
            <div className="flex flex-col gap-3">
              {/* From date */}
              <div>
                <div className="text-xs font-medium mb-2">From</div>
                <Calendar
                  mode="single"
                  selected={tempRange?.from}
                  onSelect={handleFromChange}
                  captionLayout="dropdown"
                  startMonth={CALENDAR_START_MONTH}
                  endMonth={CALENDAR_END_MONTH}
                  autoFocus
                  className="w-auto"
                />
              </div>

              {/* To date */}
              <div>
                <div className="text-xs font-medium mb-2">To</div>
                <Calendar
                  mode="single"
                  selected={tempRange?.to}
                  onSelect={handleToChange}
                  captionLayout="dropdown"
                  startMonth={CALENDAR_START_MONTH}
                  endMonth={CALENDAR_END_MONTH}
                  disabled={(date) => {
                    // Disable dates before "from" date
                    return tempRange?.from ? date < tempRange.from : false
                  }}
                  className="w-auto"
                />
              </div>

              {/* Action buttons */}
              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setTempRange(value)
                    setOpen(false)
                  }}
                >
                  Cancel
                </Button>
                <Button size="sm" onClick={handleApply}>
                  Apply
                </Button>
              </div>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

// ============================================================================
// COMPACT VERSION (inline from/to pickers)
// ============================================================================

interface DataTableDateRangeFilterCompactProps<TData> {
  column: Column<TData, unknown>
  presets?: DateRangePreset[]
}

export function DataTableDateRangeFilterCompact<TData>({
  column,
  presets = defaultPresets,
}: DataTableDateRangeFilterCompactProps<TData>) {
  const value = column.getFilterValue() as DateRangeValue | undefined
  const [selectedPreset, setSelectedPreset] = React.useState<string>("")

  // Reset selectedPreset when filter is cleared externally
  React.useEffect(() => {
    if (!value || (!value.from && !value.to)) {
      setSelectedPreset("")
    }
  }, [value])

  const handlePresetChange = (presetLabel: string | null) => {
    if (!presetLabel) return

    if (presetLabel === "custom") {
      setSelectedPreset("custom")
      return
    }

    const preset = presets.find((p) => p.label === presetLabel)
    if (preset) {
      const range = preset.getValue()
      column.setFilterValue(range)
      setSelectedPreset(presetLabel)
    }
  }

  const handleFromChange = (date: Date | undefined) => {
    const newRange = { ...value, from: date }
    column.setFilterValue(newRange)
    setSelectedPreset("custom")
  }

  const handleToChange = (date: Date | undefined) => {
    const newRange = { ...value, to: date }
    column.setFilterValue(newRange)
    setSelectedPreset("custom")
  }

  const handleClear = () => {
    column.setFilterValue(undefined)
    setSelectedPreset("")
  }

  return (
    <div className="flex flex-col gap-2">
      {/* Preset selector */}
      <Select value={selectedPreset} onValueChange={handlePresetChange}>
        <SelectTrigger className="h-7 text-xs">
          <SelectValue placeholder="Quick select" />
        </SelectTrigger>
        <SelectContent>
          {presets.map((preset) => (
            <SelectItem key={preset.label} value={preset.label}>
              {preset.label}
            </SelectItem>
          ))}
          <SelectItem value="custom">
            Custom range
          </SelectItem>
        </SelectContent>
      </Select>

      {/* From/To date pickers */}
      {(selectedPreset === "custom" || value) && (
        <div className="flex items-center gap-1">
          <Popover>
            <PopoverTrigger
              render={
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "h-7 w-24 justify-start text-xs px-2",
                    !value?.from && "text-muted-foreground"
                  )}
                />
              }
            >
              {value?.from ? format(value.from, "MM/dd/yy") : "From"}
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={value?.from}
                onSelect={handleFromChange}
                captionLayout="dropdown"
                startMonth={CALENDAR_START_MONTH}
                endMonth={CALENDAR_END_MONTH}
                autoFocus
                className="w-auto"
              />
            </PopoverContent>
          </Popover>

          <span className="text-muted-foreground text-xs">–</span>

          <Popover>
            <PopoverTrigger
              render={
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "h-7 w-24 justify-start text-xs px-2",
                    !value?.to && "text-muted-foreground"
                  )}
                />
              }
            >
              {value?.to ? format(value.to, "MM/dd/yy") : "To"}
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={value?.to}
                onSelect={handleToChange}
                captionLayout="dropdown"
                startMonth={CALENDAR_START_MONTH}
                endMonth={CALENDAR_END_MONTH}
                disabled={(date) => (value?.from ? date < value.from : false)}
                autoFocus
                className="w-auto"
              />
            </PopoverContent>
          </Popover>

          {value && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0"
              onClick={handleClear}
            >
              <X className="h-3 w-3" />
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
