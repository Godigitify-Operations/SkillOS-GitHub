/**
 * Day-range bounds for server-side date filters.
 *
 * A date picker yields a calendar day in the user's timezone. Sending that as a bare
 * `YYYY-MM-DD` makes the API read it as a UTC day, which shifts the range by the user's offset
 * (05:30 for IST). Send instants instead: the start of the local "from" day, and the start of the
 * local day after "to" as an exclusive upper bound. The API compares them as-is.
 */
export function localDayStartIso(date: Date): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export function localDayEndExclusiveIso(date: Date): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 1);
  return d.toISOString();
}
