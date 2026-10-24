import type {
  ColumnFilterOption,
  ColumnFilterType,
} from "@/components/ui/data-table/data-table-column-filter"

/**
 * Utility functions used by the data-table component system.
 */

/**
 * Converts a camelCase or PascalCase column ID into a human-readable label.
 * e.g. "firstName" → "First Name", "createdAt" → "Created At"
 */
export function humanizeColumnId(id: string): string {
  return id
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (s) => s.toUpperCase())
    .trim()
}

/**
 * Escapes a string value for safe inclusion in a CSV cell.
 * Wraps in quotes and escapes inner quotes if the value contains commas, newlines, or quotes.
 */
export function escapeCSVValue(value: string): string {
  if (value.includes(',') || value.includes('\n') || value.includes('"')) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

/**
 * Formats any column filter value into a user-friendly label.
 * Handles option lookup, booleans, number ranges, date ranges, and arrays.
 */
export function filterValueLabel(
  value: unknown,
  options?: ColumnFilterOption[],
  type?: ColumnFilterType | string
): string {
  if (value === null || value === undefined || value === "") return ""

  // 1. Number range: [min, max] (only when type is explicitly 'number')
  if (type === "number" && Array.isArray(value)) {
    const [min, max] = value as [number | undefined, number | undefined]
    if (min !== undefined && max !== undefined) {
      return `${min.toLocaleString()} – ${max.toLocaleString()}`
    }
    if (min !== undefined) return `≥ ${min.toLocaleString()}`
    if (max !== undefined) return `≤ ${max.toLocaleString()}`
    return ""
  }

  // 2. Date range object: { from?: Date, to?: Date }
  if (typeof value === "object" && !Array.isArray(value) && !(value instanceof Date)) {
    const obj = value as { from?: unknown; to?: unknown }
    const parts: string[] = []
    if (obj.from instanceof Date) parts.push(obj.from.toLocaleDateString())
    if (obj.to instanceof Date) parts.push(obj.to.toLocaleDateString())
    if (parts.length > 0) return parts.join(" – ")
  }

  if (value instanceof Date) {
    return value.toLocaleDateString()
  }

  // 3. Array of values (multiSelect, facets)
  if (Array.isArray(value)) {
    return value
      .map((v) => filterValueLabel(v, options, type))
      .filter(Boolean)
      .join(", ")
  }

  // 4. Option lookup
  const strVal = String(value)
  if (strVal === "__all__") return ""

  if (options && options.length > 0) {
    const match = options.find(
      (opt) =>
        String(opt.value) === strVal ||
        String(opt.value).toLowerCase() === strVal.toLowerCase()
    )
    if (match) return match.label
  }

  // 5. Booleans & boolean strings
  if (value === true || strVal === "true") return "Yes"
  if (value === false || strVal === "false") return "No"

  // 6. Numbers
  if (typeof value === "number") return value.toLocaleString()

  return strVal
}
