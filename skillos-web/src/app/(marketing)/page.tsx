import type { Metadata } from "next";
import { HomePage } from "@/features/home/components/home-page";

/**
 * `/` — the marketing landing page.
 *
 * A **Server Component**, which is what makes the `metadata` export work at all: a `"use client"`
 * page may export `metadata` and Next.js silently ignores it.
 *
 * Only `description` is set. The root layout's `title`, `openGraph` and canonical already describe
 * this page, and overriding `openGraph` here would replace the parent object — losing the `og:image`
 * from `app/opengraph-image.tsx` (see docs/09-seo.md).
 */
export const metadata: Metadata = {
  description:
    "Practise, complete labs, build projects and take on challenges in Techlearns SkillOS. Connect your learning to clear feedback and evidence you can carry into your Skill Passport.",
};

export default function Page() {
  return <HomePage />;
}
