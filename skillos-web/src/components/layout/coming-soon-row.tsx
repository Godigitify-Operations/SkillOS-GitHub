"use client";

import { comingSoon } from "@/lib/coming-soon";

/**
 * A link-shaped `<button>` for a destination that has no page yet.
 *
 * This exists so that `site-footer.tsx` can stay a Server Component. `comingSoon()` calls `toast()`,
 * which needs a click handler, which needs a client boundary — and putting `"use client"` at the top
 * of the footer would ship its twenty-one labels, its tagline and its legal line to the browser as
 * JavaScript for the sake of one handler. Isolating the handler in a leaf keeps the boundary as small
 * as the interactive part actually is.
 *
 * It is a `<button>` rather than an `<a href="#">` on purpose. An anchor with no real destination is
 * announced as a link, is followed by a crawler, and jumps the page to the top when clicked; a button
 * is announced as a button and does what it looks like it does. See `lib/coming-soon.ts`.
 *
 * `children` overrides `label` as the visible content — the social icons need a glyph in the button
 * and the network's name in the accessible name, which is the one case where the two differ.
 */
interface Props {
  /** The accessible name, and the visible text unless `children` is given. */
  label: string;
  className?: string;
  /** What the toast should call it. Defaults to `label`. */
  what?: string;
  children?: React.ReactNode;
}

export function ComingSoonRow({ label, className, what, children }: Props) {
  return (
    <button
      type="button"
      aria-label={children ? label : undefined}
      onClick={() => comingSoon(what ?? label)}
      className={className}
    >
      {children ?? label}
    </button>
  );
}
