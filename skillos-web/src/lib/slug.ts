/**
 * "L'Oréal For Young Women in Science 2026" → "loreal-for-young-women-in-science-2026".
 *
 * A URL slug: ASCII, lowercase, hyphen-separated. Diacritics are stripped rather than dropped (é → e,
 * not removed), and apostrophes are deleted rather than turned into hyphens, so "L'Oréal" reads as one
 * word instead of "l-oreal". The API generates real slugs for real rows; this exists for the
 * fixture-backed catalogue, so a listing row and its detail page derive the *same* address from the same
 * title.
 */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[\p{Pf}']/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
