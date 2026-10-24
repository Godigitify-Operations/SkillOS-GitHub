import type { MetadataRoute } from "next";
import { env } from "@/env";
import { REGISTER_PATH } from "@/lib/routes";

/**
 * `/sitemap.xml` — the publicly reachable pages only. Everything behind sign-in is excluded: a
 * crawler is always anonymous, and `proxy.ts` would answer it with a redirect to /signin.
 *
 * Add each marketing page here as it ships, alongside its entry in `proxy.ts`'s `MARKETING_PATHS`.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${env.siteUrl}/`,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${env.siteUrl}${REGISTER_PATH}`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];
}
