import { readSession } from "@/lib/auth/session";
import { isRefreshTokenExpired } from "@/lib/auth/session";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { MarketingAuthProvider } from "@/features/auth/components/marketing-auth-provider";

/**
 * The public site's shell: one header, one footer, and whatever page sits between them.
 *
 * A route **group**, so `(marketing)` adds no URL segment — `app/(marketing)/page.tsx` is still `/`.
 * It exists to give the header and footer a single owner: every marketing page that follows (About,
 * the product pages still to come) drops into this folder and inherits both, and the portal's
 * own chrome in `app/(dashboard)/` stays entirely separate. Nothing is shared between the two shells
 * except `components/layout/`, which is the point.
 *
 * This is a **nested** layout under `app/layout.tsx`, not a second root layout. That distinction
 * matters: two root layouts would make every navigation between the marketing site and the portal a
 * full page reload, and the `<html>`/`<body>`/font setup would have to be duplicated.
 *
 * ## Why this reads the session, and what it costs
 *
 * The header shows **Login / Sign Up** to a visitor with no session and **Go to Dashboard** to one who
 * has a session. That bit has to be known before any HTML is sent, or the header renders the wrong
 * pair and then corrects itself — a flash of "Login" at a signed-in learner, on the first screen they
 * see. The session lives in an `httpOnly` cookie, which no client JavaScript can read, so the server
 * is the only place that can answer the question at all.
 *
 * `cookies()` is a request-time API, so reading it here opts every marketing page into **dynamic
 * rendering**. That is the deliberate trade and it is cheaper than it sounds: the page has no data
 * fetching, so a request is a render and nothing else, and the SEO is untouched — a crawler receives
 * the same complete, server-rendered HTML either way. What is given up is a full-route static cache.
 *
 * The upgrade path, when this app adopts `cacheComponents` (Next.js 16's unified PPR flag): wrap the
 * header's auth slot in `<Suspense>` and the shell prerenders statically while that one chip streams.
 * It is deliberately not done here — `cacheComponents` changes caching semantics for the dashboard and
 * the auth screens too, and flipping a global flag is not part of building a home page.
 *
 * ## The guard, not enforced here
 *
 * `proxy.ts` decides who may see `/`, and the answer is everyone: `/` is in `MARKETING_PATHS`, which is
 * exempt from both of the guard's redirects. So this layout never has to send anybody away — it only
 * has to know which header to draw.
 */
export default async function MarketingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await readSession();

  /*
   * The same test `proxy.ts` applies, and it has to be the same one. A cookie whose refresh token has
   * expired is a cookie that cannot be exchanged for anything: treating it as a session would put a
   * "Go to Dashboard" button in front of somebody who is about to be bounced to /signin by the guard
   * the moment they press it.
   *
   * Note what is NOT done: the JWT's signature is not checked. This is a header, not a boundary — the
   * .NET API validates every request and is the only thing that decides what a token can reach. A
   * forged cookie earns a Dashboard button and a 401 behind it.
   */
  const signedIn = session !== null && !isRefreshTokenExpired(session);

  return (
    <>
      <SiteHeader signedIn={signedIn} />
      {/* `flex-1` against the root layout's `min-h-full flex flex-col` body, which is what keeps the
          footer at the bottom of the viewport on a page shorter than the screen. */}
      <MarketingAuthProvider signedIn={signedIn}>
        <main className="flex-1">{children}</main>
      </MarketingAuthProvider>
      <SiteFooter />
    </>
  );
}
