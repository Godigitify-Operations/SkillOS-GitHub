import { ogImage } from "@/lib/seo/og-image";

/**
 * Present because page.tsx declares its own `openGraph` for a register-specific title, and that
 * REPLACES the root's openGraph object rather than merging into it — taking the root
 * opengraph-image's `og:image` with it. Re-declaring the convention in this segment puts the card
 * back. Same implementation, no duplicated artwork.
 */
export { alt, size, contentType } from "@/lib/seo/og-image";

export default function OpengraphImage() {
  return ogImage();
}
