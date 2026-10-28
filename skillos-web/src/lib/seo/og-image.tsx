import { ImageResponse } from "next/og";

/**
 * The shared social-preview card.
 *
 * ## Why this is a module and not just `app/opengraph-image.tsx`
 *
 * Next.js merges file-convention OG images into whichever route segment the file sits in, and a
 * page's `metadata.openGraph` **replaces** its parent's object outright rather than deep-merging.
 * So the moment `/signin` declared its own `openGraph` for a page-specific title, it dropped the
 * root's image and shipped a card with no picture. Verified against the running server: `og:title`
 * and `og:url` were emitted, `og:image` was not.
 *
 * The fix is one implementation re-exported by an `opengraph-image.tsx` in each segment that
 * overrides `openGraph`. Every route then gets a card, and there is still only one place to change
 * the artwork.
 *
 * ## Why generated rather than a PNG
 *
 * `Assets/` ships no OG artwork, and the sign-in collage is portrait-ish and text-heavy — it reads
 * as mush at 1200 x 630 in a timeline. Being code, this also can't drift from the copy in layout.tsx
 * the way a hand-exported PNG would.
 *
 * `ImageResponse` supports flexbox and a subset of CSS only — no grid, no custom properties. The hex
 * values are therefore literal, and are the same ones globals.css converts to oklch: #0340E9
 * (brand), #002DAB (deep), #FE7236 (accent).
 */

export const alt = "SkillOS — Build skills through real work";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function ogImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(135deg, #0F1F4B 0%, #364DD2 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignSelf: "flex-start",
            padding: "10px 26px",
            borderRadius: 999,
            background: "#F97316",
            fontSize: 30,
            fontWeight: 700,
          }}
        >
          SkillOS
        </div>

        <div style={{ display: "flex", marginTop: 44, fontSize: 78, fontWeight: 700, lineHeight: 1.1 }}>
          Build skills through real work.
        </div>

        <div style={{ display: "flex", marginTop: 28, fontSize: 40, opacity: 0.9, lineHeight: 1.35 }}>
          Practise, build and share the evidence through Skill Passport.
        </div>

        <div style={{ display: "flex", marginTop: 52, fontSize: 30, opacity: 0.75 }}>
          Techlearns Corporate Experience Learning
        </div>
      </div>
    ),
    size,
  );
}
