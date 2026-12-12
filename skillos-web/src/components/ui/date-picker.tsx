"use client"

import * as React from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { CalendarWithSelect, type DatePreset } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

export interface DatePickerProps {
  date?: Date
  onDateChange?: (date: Date | undefined) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  readOnly?: boolean
  clearable?: boolean
  /** Minimum year in the year dropdown */
  minYear?: number
  /** Maximum year in the year dropdown */
  maxYear?: number
  /** Minimum selectable date */
  minDate?: Date
  /** Maximum selectable date */
  maxDate?: Date
  /** Start week on Monday (default: false = Sunday) */
  weekStartsOnMonday?: boolean
  /** Show week numbers (default: false) */
  showWeekNumbers?: boolean
  /** Show preset buttons (default: false) */
  showPresets?: boolean
  /** Custom presets */
  presets?: DatePreset[]
  /** Specific dates to disable */
  disabledDates?: Date[]
  /** Days of week to disable (0 = Sunday, 6 = Saturday) */
  disabledDaysOfWeek?: number[]
  /** Ghost variant for minimal look */
  variant?: "default" | "ghost"
  /** ID for the date trigger element (pairs with label htmlFor). */
  id?: string
  /** Accessible name for the date trigger. */
  "aria-label"?: string
  /** ID of an external label for the date trigger. */
  "aria-labelledby"?: string
  /** Marks the date trigger as invalid for assistive technologies. */
  "aria-invalid"?: boolean
  /** ID(s) of elements describing the date trigger (e.g. error or helper text). */
  "aria-describedby"?: string
}

function triggerContainerSizing(className?: string) {
  if (!className) return undefined
  return className
    .split(/\s+/)
    .filter((token) => {
      const utility = token.split(":").at(-1)?.replace(/^!/, "") ?? ""
      return /^(?:w-|min-w-|max-w-|basis-|grow|shrink|hidden$|invisible$)/.test(
        utility
      )
    })
    .join(" ")
}

export function DatePicker({
  date,
  onDateChange,
  placeholder = "Pick a date",
  className,
  disabled = false,
  readOnly = false,
  clearable = true,
  minYear,
  maxYear,
  minDate,
  maxDate,
  weekStartsOnMonday,
  showWeekNumbers,
  showPresets,
  presets,
  disabledDates,
  disabledDaysOfWeek,
  variant = "default",
  id,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)

  const handleSelect = (selectedDate: Date | undefined) => {
    onDateChange?.(selectedDate)
    setOpen(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    onDateChange?.(undefined)
  }

  const handleClearMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <div
      className={cn(
        "group relative inline-flex w-full align-middle",
        triggerContainerSizing(className)
      )}
    >
      <Popover
        open={open}
        onOpenChange={disabled || readOnly ? undefined : setOpen}
      >
        <PopoverTrigger
          id={id}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          disabled={disabled}
          render={
            <Button
              variant={variant === "ghost" ? "ghost" : "outline"}
              className={cn(
                "h-10 w-full flex-nowrap justify-start text-left text-base md:text-sm font-normal group",
                date && clearable && !readOnly && !disabled && "pr-8",
                !date && "text-muted-foreground",
                variant === "ghost" &&
                  "border-transparent bg-transparent hover:bg-accent/50 focus:bg-background focus:border-primary/50",
                readOnly &&
                  "bg-muted/10 text-foreground cursor-default pointer-events-none border-input/50 shadow-none",
                disabled && "bg-muted/30 opacity-50 cursor-not-allowed",
                className
              )}
            />
          }
        >
          <CalendarIcon className="mr-2 h-4 w-4 shrink-0 opacity-50" />
          <span className="flex-1 truncate">
            {date ? format(date, "PPP") : placeholder}
          </span>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <CalendarWithSelect
            selected={date}
            onSelect={handleSelect}
            minYear={minYear}
            maxYear={maxYear}
            minDate={minDate}
            maxDate={maxDate}
            weekStartsOnMonday={weekStartsOnMonday}
            showWeekNumbers={showWeekNumbers}
            showPresets={showPresets}
            presets={presets}
            disabledDates={disabledDates}
            disabledDaysOfWeek={disabledDaysOfWeek}
          />
        </PopoverContent>
      </Popover>
      {date && clearable && !readOnly && !disabled && (
        <button
          type="button"
          className={cn(
            "absolute right-1 top-1/2 z-10 flex h-6 w-6 min-w-[24px] -translate-y-1/2 items-center justify-center rounded-sm opacity-50 hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer",
            variant === "ghost" &&
              "opacity-0 group-hover:opacity-50 group-focus:opacity-50 transition-opacity"
          )}
          onClick={handleClear}
          onMouseDown={handleClearMouseDown}
          onPointerDown={handleClearMouseDown}
          aria-label="Clear date"
        >
          <X className="h-4 w-4 pointer-events-none" />
        </button>
      )}
    </div>
  )
}

// Compact version for filters - uses enhanced calendar with month/year selectors
interface DatePickerCompactProps {
  date?: Date
  onDateChange?: (date: Date | undefined) => void
  placeholder?: string
  className?: string
  /** Minimum year in the year dropdown */
  minYear?: number
  /** Maximum year in the year dropdown */
  maxYear?: number
  /** Minimum selectable date */
  minDate?: Date
  /** Maximum selectable date */
  maxDate?: Date
  /** Start week on Monday (default: false = Sunday) */
  weekStartsOnMonday?: boolean
  /** Show week numbers (default: false) */
  showWeekNumbers?: boolean
  /** Show preset buttons (default: false) */
  showPresets?: boolean
  /** Custom presets */
  presets?: DatePreset[]
  /** Specific dates to disable */
  disabledDates?: Date[]
  /** Days of week to disable (0 = Sunday, 6 = Saturday) */
  disabledDaysOfWeek?: number[]
}

export function DatePickerCompact({
  date,
  onDateChange,
  placeholder = "Date",
  className,
  minYear,
  maxYear,
  minDate,
  maxDate,
  weekStartsOnMonday,
  showWeekNumbers,
  showPresets,
  presets,
  disabledDates,
  disabledDaysOfWeek,
}: DatePickerCompactProps) {
  const [open, setOpen] = React.useState(false)

  const handleSelect = (selectedDate: Date | undefined) => {
    onDateChange?.(selectedDate)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className={cn(
              "h-7 justify-start text-left font-normal text-xs px-2",
              !date && "text-muted-foreground",
              className
            )}
          />
        }
      >
        <CalendarIcon className="mr-1 h-3 w-3" />
        {date ? format(date, "MM/dd/yy") : <span>{placeholder}</span>}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <CalendarWithSelect
          selected={date}
          onSelect={handleSelect}
          minYear={minYear}
          maxYear={maxYear}
          minDate={minDate}
          maxDate={maxDate}
          weekStartsOnMonday={weekStartsOnMonday}
          showWeekNumbers={showWeekNumbers}
          showPresets={showPresets}
          presets={presets}
          disabledDates={disabledDates}
          disabledDaysOfWeek={disabledDaysOfWeek}
        />
      </PopoverContent>
    </Popover>
  )
}

// Date range picker for filters
interface DateRangePickerProps {
  from?: Date
  to?: Date
  onFromChange?: (date: Date | undefined) => void
  onToChange?: (date: Date | undefined) => void
  className?: string
  /** Minimum selectable date */
  minDate?: Date
  /** Maximum selectable date */
  maxDate?: Date
}

export function DateRangePicker({
  from,
  to,
  onFromChange,
  onToChange,
  className,
  minDate,
  maxDate,
}: DateRangePickerProps) {
  return (
    <div className={cn("flex items-center gap-1", className)}>
      <DatePickerCompact
        date={from}
        onDateChange={onFromChange}
        placeholder="From"
        className="w-24"
        minDate={minDate}
        maxDate={to || maxDate}
      />
      <span className="text-muted-foreground text-xs">–</span>
      <DatePickerCompact
        date={to}
        onDateChange={onToChange}
        placeholder="To"
        className="w-24"
        minDate={from || minDate}
        maxDate={maxDate}
      />
    </div>
  )
}
