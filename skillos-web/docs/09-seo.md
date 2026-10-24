# SEO and metadata

## Where it lives

| File | Emits |
|---|---|
| [src/app/layout.tsx](../src/app/layout.tsx) | Site-wide `metadata` + `viewport`. Everything inherits from here. |
| [src/app/signin/page.tsx](../src/app/signin/page.tsx) | Page-specific title, description, canonical, OG/Twitter. |
| [src/lib/seo/og-image.tsx](../src/lib/seo/og-image.tsx) | The 1200x630 social card, generated with `next/og`. |
| [src/app/opengraph-image.tsx](../src/app/opengraph-image.tsx) | Registers that card for the root segment. |
| [src/app/signin/opengraph-image.tsx](../src/app/signin/opengraph-image.tsx) | …and for `/signin`. See the trap below. |
| [src/app/(marketing)/page.tsx](../src/app/(marketing)/page.tsx) | `/` — narrows `description` only, and inherits `openGraph`. |
| [src/features/home/data/structured-data.ts](../src/features/home/data/structured-data.ts) | `Organization` + `WebSite` + `FAQPage` JSON-LD for `/`. |
| [src/app/robots.ts](../src/app/robots.ts) | `robots.txt`, with the sitemap URL. |
| [src/app/sitemap.ts](../src/app/sitemap.ts) | `sitemap.xml`. |

## Five things that will bite you

### 1. `metadata` only works in Server Components

This is the whole reason `/signin` is a hybrid route. A `"use client"` page can export a `metadata`
object and Next.js will silently ignore it — no error, no warning, just no tags. Keep the route file
a Server Component and push `"use client"` down to the component that actually needs state.

### 2. …but a Client Component IS still prerendered

The easy over-correction from #1 is to conclude that a section needing state cannot be indexed. It can.
`metadata` is the only thing restricted to Server Components; `"use client"` **markup is still rendered
to HTML on the server**. A list whose filter chips need state can be a Client Component and every row
is still in the first response, as long as the default list does not wait on a click.

What this *does* forbid is making the interaction the loader. If a filter chip is what fetches the list,
the first HTML is empty and no amount of server rendering helps. Server-fetch the default; let the chip
narrow it.

### 3. `openGraph` REPLACES the parent's object — it does not merge

`/signin` sets `openGraph` for a page-specific title. That discards **everything** the root layout
put there, including the `og:image` contributed by the root's `opengraph-image.tsx`. Verified on the
running server: `og:title` and `og:url` were emitted, `og:image` was not, and every social preview
would have shipped without a picture.

The fix is `src/app/signin/opengraph-image.tsx`, which re-exports the shared generator so the segment
declares the convention for itself. **Any new route that overrides `openGraph` needs the same
two-line file**, or it silently loses its card.

### 4. `proxy.ts` will eat your SEO endpoints

`robots.txt`, `sitemap.xml`, and `opengraph-image` are app-router routes, not static files. The guard
in [src/proxy.ts](../src/proxy.ts) redirects anything it doesn't recognise to `/signin`, and a crawler
is always anonymous — so all three returned `307 -> /signin` until they were added to the matcher's
exclusion list, along with the `.txt` / `.xml` / `.webmanifest` extensions.

If you add another metadata route (`manifest.webmanifest`, `twitter-image`, `icon`), add it to that
matcher and then **curl it without a cookie** to confirm it answers 200.

### 5. `metadataBase` is required for absolute URLs

Canonicals and OG image URLs must be absolute or crawlers drop them, and Next.js cannot infer an
origin at build time. It comes from `SITE_URL` (see [src/env.ts](../src/env.ts)), which defaults to
`http://localhost:3000` so a fresh clone still builds.

**Set `SITE_URL` in production.** If you don't, the deployed page advertises
`<link rel="canonical" href="http://localhost:3000/signin">`, which is worse than having no canonical
at all.

## Why the sitemap is short

It lists only URLs an anonymous visitor can actually reach: `/` and `/register`. Everything else sits
behind `proxy.ts`, which redirects a signed-out request — and a crawler is always signed out. Listing
those would submit a sitemap of redirects, which Search Console reports as errors.

**A new public page needs two edits, not one:** the sitemap entry *and* `MARKETING_PATHS` in
[proxy.ts](../src/proxy.ts). Miss the second and the URL you just submitted answers a `307` to `/signin`.

## `/signin` is `noindex` now — this is what that revisit was for

This section used to say indexing the sign-in page was right *because* it doubled as the brand's only
public page, and to revisit the moment a real landing page existed. It does:
[/](../src/app/(marketing)/page.tsx). So `/signin` carries `robots: { index: false, follow: true }` and
has been dropped from the sitemap. A sign-in form is a poor search result on its own and would compete
with the page you actually want ranking. `follow` stays on so the crawl still walks through to
`/register`.

`/register` is deliberately **not** noindexed: it has its own headline and copy, and it is where an ad
click or a search for "SkillOS sign up" should be able to land.

## Verifying a change

Metadata is easy to break invisibly, so check the delivered HTML rather than the source:

```bash
bun run build && bun start                      # metadata differs between dev and prod
curl -s localhost:3000/ | grep -oE '<(title|meta|link)[^>]*>'
curl -s localhost:3000/signin | grep -oE '<meta name="robots"[^>]*>'  # noindex, follow
curl -s -o /dev/null -w '%{http_code}\n' localhost:3000/robots.txt   # must be 200, not 307
```
