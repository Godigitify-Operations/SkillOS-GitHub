/**
 * Config the BROWSER is allowed to see. The counterpart to `env.ts`, which is `server-only`.
 *
 * Deliberately a separate file rather than a branch inside `env.ts`: that module's `server-only`
 * import is the build-time guard that stops `API_BASE_URL` and the session handling reaching a
 * Client Component, and the guard is worth more than the convenience of one file.
 *
 * Everything here must be `NEXT_PUBLIC_`, and every read must be a literal
 * `process.env.NEXT_PUBLIC_X` — Next.js inlines those textually at BUILD time, so
 * `process.env[name]` or a destructured lookup produces `undefined` in the bundle rather than the
 * value. Which also means: changing one of these on the App Service does nothing. It is a build
 * input, and the pipeline passes it to `next build` (pipelines/stages/frontend.yml).
 */

/**
 * Base URL of the .NET API **as the browser reaches it**, no trailing slash.
 *
 * Not the same variable as the server's `API_BASE_URL` even where the value is identical: one is a
 * public origin a user's machine must be able to resolve, the other is whatever this Next.js server
 * can reach — those diverge the day the API moves behind a private endpoint, and finding that out
 * from a broken production site is the expensive way.
 *
 * This is a real origin, not a path, because these calls are cross-origin on purpose — see
 * `api/transports/direct.ts`. The origin must also be listed in the API's `Cors:AllowedOrigins`.
 */
const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();

if (!apiBaseUrl) {
  // Thrown at module load, so it surfaces during `next build` rather than as a failed fetch on a
  // signed-in screen. An empty value would otherwise resolve every request against the site's own
  // origin and 404 quietly.
  throw new Error(
    "Missing required environment variable NEXT_PUBLIC_API_BASE_URL. Copy .env.example to .env.local and fill it in.",
  );
}

export const publicEnv = {
  apiBaseUrl: apiBaseUrl.replace(/\/+$/, ""),
};
