"use client"

import * as React from "react"
import { ChevronDown, ChevronUp, Minus, Plus, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { formatNumber, parseNumericInput, clampNumber } from "@/lib/number-format"
import { Input } from "@/components/ui/input"

export interface NumberInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
  value?: number
  defaultValue?: number
  onChange?: (value: number | undefined) => void
  min?: number
  max?: number
  step?: number
  precision?: number
  showControls?: boolean
  clearable?: boolean
  allowNegative?: boolean
  allowDecimal?: boolean
  variant?: "default" | "ghost"
  inputSize?: "default" | "sm"
  controlsVariant?: "stacked" | "chevron" | "horizontal" | "horizontal-rounded" | "end" | "end-rounded"
  format?: "number" | "currency" | "percentage"
  currency?: string
  /**
   * BCP 47 locale for `format="currency"` grouping and decimal separators.
   * Defaults to `"en-US"`. Pass the tenant locale (e.g. `"de-DE"`) so a
   * European tenant sees `1.234,56 €` rather than English separators.
   *
   * @example
   * <NumberInput format="currency" currency="EUR" locale="de-DE" value={1234.56} />
   */
  locale?: string
}

const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  (
    {
      className,
      value: controlledValue,
      defaultValue,
      onChange,
      min,
      max,
      step = 1,
      precision = 2,
      showControls = true,
      clearable = false,
      allowNegative = true,
      allowDecimal = true,
      variant = "default",
      inputSize,
      controlsVariant = "stacked",
      format = "number",
      currency = "USD",
      locale = "en-US",
      disabled,
      readOnly,
      onFocus: userOnFocus,
      onBlur: userOnBlur,
      onKeyDown: userOnKeyDown,
      onWheel: userOnWheel,
      ...props
    },
    ref
  ) => {
    const [internalValue, setInternalValue] = React.useState<number | undefined>(
      controlledValue ?? defaultValue
    )
    const [displayValue, setDisplayValue] = React.useState("")
    const isFocusedRef = React.useRef(false)

    // Determine if component is controlled or uncontrolled.
    // Treat null and "" as undefined (unset) — neither is a valid number, and
    // react-hook-form initialises numeric fields to "", which would otherwise
    // be treated as a controlled value and flow into formatting/clamping.
    const safeControlledValue =
      controlledValue === null || (controlledValue as unknown) === ""
        ? undefined
        : controlledValue
    const isControlled = safeControlledValue !== undefined
    const value = isControlled ? safeControlledValue : internalValue

    const formatOpts = React.useMemo(
      () => ({ precision, allowDecimal, format, currency, locale }),
      [precision, allowDecimal, format, currency, locale]
    )

    // Format number for display
    const formatDisplay = React.useCallback((num: number | undefined): string => {
      return formatNumber(num, formatOpts)
    }, [formatOpts])

    // Parse display value to number
    const parse = React.useCallback((str: string): number | undefined => {
      return parseNumericInput(str, { allowNegative, allowDecimal })
    }, [allowNegative, allowDecimal])

    // Clamp value between min and max
    const clamp = React.useCallback((num: number | undefined): number | undefined => {
      return clampNumber(num, min, max)
    }, [min, max])

    // Update value and also reformat display (used by increment/decrement/clear)
    const updateValueAndDisplay = React.useCallback((newValue: number | undefined) => {
      const clamped = clamp(newValue)

      if (!isControlled) {
        setInternalValue(clamped)
      }

      setDisplayValue(formatDisplay(clamped))
      onChange?.(clamped)
    }, [clamp, isControlled, formatDisplay, onChange])

    // Sync display value from controlled value — only when NOT focused
    React.useEffect(() => {
      if (!isFocusedRef.current) {
        setDisplayValue(formatDisplay(value))
      }
    }, [value, formatDisplay])

    const handleInputChange = React.useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
      const inputValue = e.target.value
      setDisplayValue(inputValue)

      // Parse but do NOT clamp during typing — allow intermediate states
      const parsed = parse(inputValue)

      if (!isControlled) {
        setInternalValue(parsed)
      }
      onChange?.(parsed)
    }, [parse, isControlled, onChange])

    const handleFocus = React.useCallback((e: React.FocusEvent<HTMLInputElement>) => {
      isFocusedRef.current = true
      // Show raw number on focus so user can edit without formatting
      if (value !== undefined && !isNaN(value)) {
        setDisplayValue(allowDecimal ? String(value) : String(Math.trunc(value)))
      }
      userOnFocus?.(e)
    }, [value, allowDecimal, userOnFocus])

    const handleBlur = React.useCallback((e: React.FocusEvent<HTMLInputElement>) => {
      isFocusedRef.current = false

      // Parse from the DOM element's current value, not React state.
      // This avoids a race condition where the useEffect sync (lines 102-106)
      // can reformat displayValue between onChange and onBlur, corrupting the parse.
      const rawText = e.currentTarget.value
      const parsed = parse(rawText)
      const clamped = clamp(parsed)

      if (!isControlled) {
        setInternalValue(clamped)
      }
      onChange?.(clamped)

      // Reformat display
      setDisplayValue(formatDisplay(clamped))
      userOnBlur?.(e)
    }, [parse, clamp, isControlled, onChange, formatDisplay, userOnBlur])

    const handleIncrement = React.useCallback(() => {
      const newValue = (value ?? 0) + step
      updateValueAndDisplay(newValue)
    }, [value, step, updateValueAndDisplay])

    const handleDecrement = React.useCallback(() => {
      const newValue = (value ?? 0) - step
      updateValueAndDisplay(newValue)
    }, [value, step, updateValueAndDisplay])

    const handleClear = React.useCallback((e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      updateValueAndDisplay(undefined)
    }, [updateValueAndDisplay])

    const handleKeyDown = React.useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "ArrowUp") {
        e.preventDefault()
        handleIncrement()
      } else if (e.key === "ArrowDown") {
        e.preventDefault()
        handleDecrement()
      } else {
        // Block non-numeric printable characters.
        // Allow: control keys (length > 1), digits, minus (if allowNegative), decimal separator (. or ,),
        //        and clipboard shortcuts (Ctrl/Cmd + A/C/V/X/Z).
        // Note: '.' and ',' are always allowed here; parse()/blur strips them when allowDecimal=false.
        const isControlKey = e.key.length > 1                            // Backspace, Tab, Delete, etc.
        const isClipboard = (e.ctrlKey || e.metaKey) &&
          ["a", "c", "v", "x", "z"].includes(e.key.toLowerCase())
        const isDigit = /^\d$/.test(e.key)
        const isMinus = e.key === "-" && allowNegative
        const isDecimal = e.key === "." || e.key === ","

        if (!isControlKey && !isClipboard && !isDigit && !isMinus && !isDecimal) {
          e.preventDefault()
        }
      }
      userOnKeyDown?.(e)
    }, [handleIncrement, handleDecrement, allowNegative, userOnKeyDown])

    const handleWheel = React.useCallback((e: React.WheelEvent<HTMLInputElement>) => {
      if (disabled) return

      // Only change value on wheel if input is focused
      if (document.activeElement === e.currentTarget) {
        e.preventDefault()
        if (e.deltaY < 0) {
          handleIncrement()
        } else if (e.deltaY > 0) {
          handleDecrement()
        }
      }
      userOnWheel?.(e)
    }, [disabled, handleIncrement, handleDecrement, userOnWheel])

    // Derive layout category from controlsVariant
    const isHorizontal = controlsVariant === "horizontal" || controlsVariant === "horizontal-rounded"
    const isEnd = controlsVariant === "end"         // absolute-positioned inline buttons
    const isEndRounded = controlsVariant === "end-rounded"  // flex-row button group
    const isStacked = controlsVariant === "stacked" || controlsVariant === "chevron"
    const isRounded = controlsVariant === "horizontal-rounded" || controlsVariant === "end-rounded"
    const useChevrons = controlsVariant === "chevron"

    const IncrementIcon = useChevrons ? ChevronUp : Plus
    const DecrementIcon = useChevrons ? ChevronDown : Minus
    const incrementDisabled = disabled || readOnly || (max !== undefined && (value ?? 0) >= max)
    const decrementDisabled = disabled || readOnly || (min !== undefined && (value ?? 0) <= min)

    const ghostVisibility = variant === "ghost"
      ? "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
      : undefined

    const hasControls = showControls && !readOnly
    const isSm = inputSize === "sm"

    // Size-aware tokens
    const inputSizeClass = isSm ? "h-8 text-xs" : undefined
    const iconClass = isSm ? "h-3 w-3" : "h-4 w-4"
    const stackedIconClass = isSm ? "h-2.5 w-2.5" : "h-3.5 w-3.5"
    const stackedWidth = isSm ? "w-6" : "w-8"
    const hBtnClass = isSm ? "h-8 w-8" : "h-10 w-10"

    // Shared button styles for horizontal/end standalone buttons
    const standaloneButtonClass = cn(
      "flex items-center justify-center shrink-0 hover:bg-accent hover:text-accent-foreground active:bg-accent/80 disabled:pointer-events-none disabled:opacity-50 transition-colors",
      isRounded
        ? cn(isSm ? "h-7 w-7" : "h-8 w-8", "rounded-full border border-input bg-card")
        : cn(isSm ? "h-8 w-8" : "h-10 w-10", "rounded-md border border-input bg-card"),
    )

    // Shared button styles for end-variant inline buttons
    const endButtonClass = cn(
      "flex items-center justify-center hover:bg-accent hover:text-accent-foreground active:bg-accent/80 disabled:pointer-events-none disabled:opacity-50 transition-colors",
      isRounded
        ? cn(isSm ? "h-5 w-5" : "h-7 w-7", "rounded-full border border-input")
        : cn(isSm ? "h-6 w-6" : "h-8 w-8", "rounded-md border border-input"),
    )

    // Compute right padding for stacked/end layouts
    const inputRightPadding = (() => {
      if (!hasControls) return undefined
      if (isStacked) return isSm ? "pr-7" : "pr-10"
      if (isEndRounded) return isSm ? "pr-[3.75rem]" : "pr-[5.25rem]"  // absolute layout
      return undefined
    })()

    // Compute clearable offset
    const clearableRightOffset = (() => {
      if (!hasControls) return "right-2 top-1/2 -translate-y-1/2"
      if (isStacked) return isSm ? "right-6 top-1/2 -translate-y-1/2" : "right-9 top-1/2 -translate-y-1/2"
      if (isEndRounded) return isSm ? "right-[3rem] top-1/2 -translate-y-1/2" : "right-[4.5rem] top-1/2 -translate-y-1/2"
      return "right-2 top-1/2 -translate-y-1/2"
    })()

    return (
      <div
        role="group"
        aria-label={props["aria-label"] ?? "Number input"}
        className={cn(
          "relative isolate w-full group",
          isHorizontal && hasControls && isRounded && "flex items-center gap-1",
          isHorizontal && hasControls && !isRounded && "flex items-center",
          isEnd && hasControls && "flex items-center",
        )}
      >
        {/* Horizontal-rounded: original floating round button */}
        {isHorizontal && hasControls && isRounded && (
          <button
            type="button"
            onClick={handleDecrement}
            disabled={decrementDisabled}
            className={cn(standaloneButtonClass, ghostVisibility)}
            tabIndex={-1}
          >
            <DecrementIcon className={cn("shrink-0 text-muted-foreground", iconClass)} />
            <span className="sr-only">Decrement</span>
          </button>
        )}

        {/* Horizontal: attached left decrement button */}
        {isHorizontal && hasControls && !isRounded && (
          <button
            type="button"
            onClick={handleDecrement}
            disabled={decrementDisabled}
            className={cn(
              "flex items-center justify-center shrink-0 rounded-l-md border border-r-0 border-input bg-card",
              "hover:bg-accent hover:text-accent-foreground active:bg-accent/80",
              "disabled:pointer-events-none disabled:opacity-50 transition-colors",
              hBtnClass,
              ghostVisibility,
            )}
            tabIndex={-1}
          >
            <DecrementIcon className={cn("shrink-0 text-muted-foreground", iconClass)} />
            <span className="sr-only">Decrement</span>
          </button>
        )}

        <Input
          ref={ref}
          type="text"
          inputMode={allowDecimal ? "decimal" : "numeric"}
          value={displayValue}
          onChange={handleInputChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          onWheel={handleWheel}
          disabled={disabled}
          readOnly={readOnly}
          className={cn(
            "w-full min-w-0",
            inputSizeClass,
            isHorizontal && "text-center",
            isHorizontal && hasControls && !isRounded && "rounded-none",
            isEnd && hasControls && "rounded-r-none border-r-0",
            inputRightPadding,
            clearable && value !== undefined && !inputRightPadding && "pr-10",
            format === "currency" && !isHorizontal && "text-right",
            className,
          )}
          {...props}
        />

        {clearable && value !== undefined && (
          <button
            type="button"
            onClick={handleClear}
            disabled={disabled || readOnly}
            className={cn(
              "absolute flex items-center justify-center h-6 w-6 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors z-20",
              clearableRightOffset,
              ghostVisibility,
              (disabled || readOnly) && "pointer-events-none opacity-0",
            )}
            tabIndex={-1}
          >
            <X className="h-3 w-3" />
            <span className="sr-only">Clear value</span>
          </button>
        )}

        {/* Horizontal-rounded: original floating round button */}
        {isHorizontal && hasControls && isRounded && (
          <button
            type="button"
            onClick={handleIncrement}
            disabled={incrementDisabled}
            className={cn(standaloneButtonClass, ghostVisibility)}
            tabIndex={-1}
          >
            <IncrementIcon className={cn("shrink-0 text-muted-foreground", iconClass)} />
            <span className="sr-only">Increment</span>
          </button>
        )}

        {/* Horizontal: attached right increment button */}
        {isHorizontal && hasControls && !isRounded && (
          <button
            type="button"
            onClick={handleIncrement}
            disabled={incrementDisabled}
            className={cn(
              "flex items-center justify-center shrink-0 rounded-r-md border border-l-0 border-input bg-card",
              "hover:bg-accent hover:text-accent-foreground active:bg-accent/80",
              "disabled:pointer-events-none disabled:opacity-50 transition-colors",
              hBtnClass,
              ghostVisibility,
            )}
            tabIndex={-1}
          >
            <IncrementIcon className={cn("shrink-0 text-muted-foreground", iconClass)} />
            <span className="sr-only">Increment</span>
          </button>
        )}

        {/* End: flex-row button group fused to the input */}
        {isEnd && hasControls && (
          <>
            <button
              type="button"
              onClick={handleDecrement}
              disabled={decrementDisabled}
              className={cn(
                "flex items-center justify-center shrink-0 border border-r-0 border-input bg-card",
                "hover:bg-accent hover:text-accent-foreground active:bg-accent/80",
                "disabled:pointer-events-none disabled:opacity-50 transition-colors",
                hBtnClass,
                ghostVisibility,
              )}
              tabIndex={-1}
            >
              <Minus className={cn("shrink-0 text-muted-foreground", iconClass)} />
              <span className="sr-only">Decrement</span>
            </button>
            <button
              type="button"
              onClick={handleIncrement}
              disabled={incrementDisabled}
              className={cn(
                "flex items-center justify-center shrink-0 rounded-r-md border border-input bg-card",
                "hover:bg-accent hover:text-accent-foreground active:bg-accent/80",
                "disabled:pointer-events-none disabled:opacity-50 transition-colors",
                hBtnClass,
                ghostVisibility,
              )}
              tabIndex={-1}
            >
              <Plus className={cn("shrink-0 text-muted-foreground", iconClass)} />
              <span className="sr-only">Increment</span>
            </button>
          </>
        )}

        {/* End-rounded: original absolute-positioned floating round buttons */}
        {isEndRounded && hasControls && (
          <div className={cn(
            "absolute right-0 top-0 bottom-0 flex items-center gap-0.5 px-1 z-10",
            ghostVisibility,
          )}>
            <button
              type="button"
              onClick={handleDecrement}
              disabled={decrementDisabled}
              className={endButtonClass}
              tabIndex={-1}
            >
              <Minus className={cn("shrink-0 text-muted-foreground", isSm ? "h-2.5 w-2.5" : "h-3.5 w-3.5")} />
              <span className="sr-only">Decrement</span>
            </button>
            <button
              type="button"
              onClick={handleIncrement}
              disabled={incrementDisabled}
              className={endButtonClass}
              tabIndex={-1}
            >
              <Plus className={cn("shrink-0 text-muted-foreground", isSm ? "h-2.5 w-2.5" : "h-3.5 w-3.5")} />
              <span className="sr-only">Increment</span>
            </button>
          </div>
        )}

        {/* Stacked / Chevron: vertically stacked on the right */}
        {isStacked && hasControls && (
          <div className={cn(
            "absolute right-0 top-0 bottom-0 flex h-full z-10",
            stackedWidth,
            ghostVisibility,
          )}>
            <div className="flex flex-col border-l border-input w-full h-full rounded-r-md overflow-hidden">
              <button
                type="button"
                onClick={handleIncrement}
                disabled={incrementDisabled}
                className="flex flex-1 items-center justify-center hover:bg-accent hover:text-accent-foreground active:bg-accent/80 disabled:pointer-events-none disabled:opacity-50 transition-colors"
                tabIndex={-1}
              >
                <IncrementIcon className={cn("shrink-0 text-muted-foreground", stackedIconClass)} />
                <span className="sr-only">Increment</span>
              </button>
              <button
                type="button"
                onClick={handleDecrement}
                disabled={decrementDisabled}
                className="flex flex-1 items-center justify-center hover:bg-accent hover:text-accent-foreground active:bg-accent/80 disabled:pointer-events-none disabled:opacity-50 border-t border-input transition-colors"
                tabIndex={-1}
              >
                <DecrementIcon className={cn("shrink-0 text-muted-foreground", stackedIconClass)} />
                <span className="sr-only">Decrement</span>
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }
)
NumberInput.displayName = "NumberInput"

export { NumberInput }
