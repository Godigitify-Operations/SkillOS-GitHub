/**
 * Shared utilities for numeric input components (NumberInput).
 */

export interface FormatNumberOptions {
  precision: number
  allowDecimal: boolean
  format?: "number" | "currency" | "percentage"
  currency?: string
  /**
   * BCP 47 locale for currency grouping and decimal separators.
   * Defaults to `"en-US"`. Pass the tenant locale (e.g. `"de-DE"`) so
   * `1.234,56 €` renders instead of `$1,234.56`-style English separators.
   *
   * @example
   * formatNumber(1234.56, { precision: 2, allowDecimal: true, format: "currency", currency: "EUR", locale: "de-DE" })
   */
  locale?: string
}

/** Format a number for display */
export function formatNumber(
  num: number | null | undefined,
  options: FormatNumberOptions
): string {
  // `isNaN` coerces before testing, so `isNaN("")` is false and the old guard
  // let empty strings through to `.toFixed()` — a crash, and "" is the ordinary
  // initial value of a react-hook-form numeric field. Reject anything that is
  // not a real number; coerce numeric-looking strings rather than dropping them.
  const value = typeof num === "number" ? num : Number(num)
  if (
    num === undefined ||
    num === null ||
    (typeof num !== "number" && String(num).trim() === "") ||
    !Number.isFinite(value)
  ) {
    return ""
  }
  num = value

  switch (options.format) {
    case "currency":
      return new Intl.NumberFormat(options.locale ?? "en-US", {
        style: "currency",
        currency: options.currency ?? "USD",
        minimumFractionDigits: options.precision,
        maximumFractionDigits: options.precision,
      }).format(num)
    case "percentage":
      return `${num.toFixed(options.precision)}%`
    default:
      return num.toFixed(options.allowDecimal ? options.precision : 0)
  }
}

/** Parse a display string to a number, respecting sign and decimal constraints */
export function parseNumericInput(
  str: string,
  options: { allowNegative: boolean; allowDecimal: boolean }
): number | undefined {
  if (!str) return undefined

  let cleaned = str.replace(/[^0-9.-]/g, "")

  if (!options.allowNegative) {
    cleaned = cleaned.replace(/-/g, "")
  }

  if (!options.allowDecimal) {
    cleaned = cleaned.split(".")[0]
  }

  const parsed = parseFloat(cleaned)
  if (isNaN(parsed)) return undefined

  return parsed
}

/** Clamp a number between min and max bounds */
export function clampNumber(
  num: number | undefined,
  min: number | undefined,
  max: number | undefined
): number | undefined {
  if (num === undefined) return undefined

  let clamped = num
  if (min !== undefined && clamped < min) clamped = min
  if (max !== undefined && clamped > max) clamped = max

  return clamped
}
