import { ogImage } from "@/lib/seo/og-image";

/** Site-wide social preview card. Implementation — and the reason it's shared — in lib/seo/og-image.tsx. */
export { alt, size, contentType } from "@/lib/seo/og-image";

export default function OpengraphImage() {
  return ogImage();
}
