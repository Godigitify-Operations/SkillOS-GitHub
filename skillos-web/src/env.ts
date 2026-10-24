import "server-only";

/**
 * Server-only environment config.
 *
 * The `server-only` import above is a build-time guard: if any Client Component ever imports this
 * file, the build fails rather than silently shipping the server's own view of the API and the
 * session handling to the browser.
 *
 * The browser is not shut out of the API — it calls it directly, and `env.public.ts` is where its
 * half of the configuration lives. The line this file defends is narrower and sharper than that:
 * what the bundle may contain is one ≤60-minute access token and a public origin, and never the
 * refresh token or anything that reads the cookie holding it. See docs/02-architecture.md.
 */

function required(name: string, value: string | undefined): string {
  if (!value || value.trim() === "") {
    throw new Error(
      `Missing required environment variable ${name}. Copy .env.example to .env.local and fill it in.`,
    );
  }
  return value.trim();
}

export const env = {
  /** Base URL of the .NET API, no trailing slash. */
  apiBaseUrl: required("API_BASE_URL", process.env.API_BASE_URL).replace(/\/+$/, ""),
  /**
   * Public origin this app is served from, no trailing slash.
   *
   * Only used to build the absolute URLs that SEO metadata requires — `metadataBase`, canonicals,
   * and OG image URLs. Next.js cannot infer an origin at build time, and a relative OG image URL is
   * silently ignored by every crawler, so this has to be stated.
   *
   * Unlike `apiBaseUrl` this is NOT `required()`: a wrong canonical is a soft SEO problem, while
   * refusing to boot over it would stop a fresh clone from running. It defaults to the dev origin
   * and must be set for real in production.
   */
  siteUrl: (process.env.SITE_URL?.trim() || "http://localhost:3000").replace(/\/+$/, ""),
  sessionCookieName: process.env.SESSION_COOKIE_NAME?.trim() || "skillos_session",
  allowInsecureApiTls: process.env.ALLOW_INSECURE_API_TLS === "1",
  isProduction: process.env.NODE_ENV === "production",
};
