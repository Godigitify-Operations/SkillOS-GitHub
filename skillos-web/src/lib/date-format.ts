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

/**
 * "12 mins ago", "3 hrs ago", "4d ago", then "Jan 5" — the one relative format for activity feeds.
 * Returns "" for an unparseable value so a bad timestamp renders as nothing rather than "NaN".
 */
export function formatRelativeTime(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diffMins = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000));
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins} min${diffMins === 1 ? "" : "s"} ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} hr${diffHours === 1 ? "" : "s"} ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/**
 * The viewer's IANA time zone ("Asia/Kolkata"), for reports whose "this month" must be their calendar
 * month rather than UTC's. Call it in a query function, never during render — the server has no viewer.
 */
export function browserTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

/** Formats a contest UTC start/end ISO range in the user's local timezone. */
export function formatLocalScheduleSummary(
  startIso?: string | null,
  endIso?: string | null,
  fallback = "—",
): string {
  if (!startIso) return fallback;
  const start = new Date(startIso);
  if (Number.isNaN(start.getTime())) return fallback;
  const datePart = start.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const startTime = start.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  if (!endIso) return `${datePart}, ${startTime}`;
  const end = new Date(endIso);
  if (Number.isNaN(end.getTime())) return `${datePart}, ${startTime}`;
  const sameDay =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    start.getDate() === end.getDate();
  const endTime = end.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  if (sameDay) {
    return `${datePart}, ${startTime} – ${endTime}`;
  }
  const endDatePart = end.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${datePart}, ${startTime} – ${endDatePart}, ${endTime}`;
}
