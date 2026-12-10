/**
 * "Priya Sharma" → "PS", "priya" → "P", "" → "?". First letter of the first and last words.
 *
 * One implementation for every avatar fallback, so a person's initials are the same on the
 * leaderboard, a roster and their own settings page.
 */
export function getInitials(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}
