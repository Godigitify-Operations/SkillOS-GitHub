/**
 * The app's fixed destinations, as constants rather than as literals scattered through the code.
 *
 * `HOME_PATH` is the one that earns a file. Several places decide where a signed-in learner lands —
 * the route guard, the password sign-in, the Google callback, the wordmark in two shells, and the
 * sidebar's Home row — and moving it while missing one of them does not fail loudly. It strands
 * somebody on a 404, or on a redirect loop, in a flow nobody re-tests.
 */
export const HOME_PATH = "/dashboard";

export const SIGN_IN_PATH = "/signin";

/**
 * The marketing landing page. Both signed-out and signed-in visitors may see it — it is the first
 * path that is neither protected nor signed-out-only; see `MARKETING_PATHS` in `proxy.ts`.
 *
 * Named `LANDING_PATH` rather than `HOME_PATH` because that name is the *portal's* home. The site
 * header's wordmark points here; the portal sidebar's points at `HOME_PATH`.
 */
export const LANDING_PATH = "/";

/** Account creation. The marketing header, footer and sign-in form all send people here. */
export const REGISTER_PATH = "/register";

/**
 * The admin console's home, and the prefix every one of its screens hangs off.
 *
 * `proxy.ts` chooses this path when effective permissions include AdminDashboard View. Users who hold
 * another console menu without that grant land on their first permitted console route.
 */
export const ADMIN_PATH = "/admin";
