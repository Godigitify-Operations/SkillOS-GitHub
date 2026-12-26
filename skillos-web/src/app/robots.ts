import type { MetadataRoute } from "next";
import { env } from "@/env";
import {
  AUTH_PATH,
  CODE_STUDIO_PATH,
  COLLABORATE_PATH,
  COURSES_PATH,
  DASHBOARD_PATH,
  INSTITUTE_ADMIN_PATH,
  LEGACY_STUDENTS_PREFIX,
  MENTOR_PATH,
} from "@/lib/routes";

/**
 * robots.txt, generated so the sitemap URL can't fall out of sync with SITE_URL.
 *
 * Everything behind the session is disallowed — not as a security measure (proxy.ts and the .NET
 * AuthenticationPreprocessor do that, and a crawler is anonymous so it only ever gets redirected
 * anyway) but to stop the dashboard's URLs being crawled into a pile of redirects to /signin, which
 * is wasted crawl budget and looks like a soft-404 farm.
 *
 * `/api/` is disallowed for the same reason: those routes answer JSON or 401, never a page.
 *
 * `/auth/` is kept even though nothing serves it today. It is where a federated sign-in's callback
 * belongs, and such a URL means nothing without a live authorization code on the query string —
 * indexed, it would be a search result that always fails. Cheaper here than as page metadata,
 * because this saves the fetch rather than discarding it afterwards.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        `${AUTH_PATH}/`,
        "/users",
        DASHBOARD_PATH,
        COURSES_PATH,
        CODE_STUDIO_PATH,
        COLLABORATE_PATH,
        `${LEGACY_STUDENTS_PREFIX}/`,
        `${INSTITUTE_ADMIN_PATH}/`,
        `${MENTOR_PATH}/`,
      ],
    },
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
