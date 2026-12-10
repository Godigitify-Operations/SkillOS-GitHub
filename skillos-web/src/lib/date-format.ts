/** Formats a local Date as YYYY-MM-DD without UTC timezone shift. */
export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * "05 Jan 2026" — the one display format for a calendar date across admin tables, cohorts and
 * contests. Returns `fallback` for a missing or unparseable value, so callers don't each re-invent
 * the guard ("—", "TBA", …).
 */
export function formatDisplayDate(value: string | Date | null | undefined, fallback = "—"): string {
  if (!value) return fallback;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}
