# Getting started

## What this is

`skillos-web` is the Next.js frontend for the SkillOS .NET API. The API owns all data,
authentication and authorization; this app is a client for it.

## Prerequisites

- **Bun** (used instead of npm — faster installs, and it runs the dev server)
- **The .NET API running locally**, which in turn needs **PostgreSQL**

## First run

```bash
cd skillos-web
bun install
# create .env.local — see below
bun dev                        # http://localhost:3000
```

You also need the API up, in a second terminal:

```bash
cd ..
dotnet run --project SkillOS.Api      # http://localhost:5000, Swagger at /swagger
```

> No environment variables needed: `SkillOS.Api/Properties/launchSettings.json` sets
> `ASPNETCORE_ENVIRONMENT=Development` (without it the API skips `appsettings.Development.json` and
> dies with `JwtSettings:SecretKey is not configured`) and pins port 5000, which is what
> `API_BASE_URL` in `.env.local` points at. Keep those two in step if you ever change the port.

### What has to be in `.env.local`

`.env*` is gitignored, `.env.example` included, so a fresh clone has nothing to copy from. The
three that matter:

| Variable | Value locally | Why |
|---|---|---|
| `API_BASE_URL` | `http://localhost:5000` | Where **this server** reaches the API. Read by Server Components and the `/api/auth/*` routes. |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:5000` | Where **the browser** reaches the API — client code calls it directly. Inlined at build time; `src/env.public.ts` throws without it. |
| `SESSION_COOKIE_NAME` | `skillos_session` | Rarely needs changing. |

Optional: `SITE_URL` (absolute URLs for SEO metadata, defaults to `http://localhost:3000`).

Because the browser calls the API cross-origin, **`http://localhost:3000` must be in the API's
`Cors:AllowedOrigins`** — `SkillOS.Api/appsettings.Development.json` already lists it. If every
signed-in screen comes up empty while the API's log looks healthy, that is the first thing to check;
a CORS rejection shows up only in the browser console.

Sign in with the seeded admin from the backend's `CLAUDE.md`:

```
admin@techlearns.com  /  Admin#SkillOS@2026
```

Note the login field is **username**, not email — the API's `LoginCommand` takes `userName`. The
seeded admin's username happens to look like an email address.

## Scripts

| Command | What it does |
|---|---|
| `bun dev` | Dev server on :3000 |
| `bun run build` | Production build — run this before you push; it typechecks too |
| `bun run lint` | ESLint |
| `bun x tsc --noEmit` | Typecheck only (faster than a full build) |

## Where things live

```
src/
  app/                      Routes. A folder = a URL segment; (parentheses) = route group, no segment.
    (marketing)/            Public site — header + footer shell
      page.tsx              /  — the landing page
    (portal)/               Console shell — sidebar + topbar for admins and institute users
      (admin)/admin/        /admin — the console home
      institute-admin/      /institute-admin/* — institute courses, students, contests
    (learner)/              Learner shell — StudentPageLayout, mounted once for these screens
      dashboard/            /dashboard — the learner home
      courses/ · code-studio/ · skill-passport/
    signin/ · register/     The auth screens
    api/auth/               signin · register · logout · token · google — the only route handlers;
                            each one writes, spends or clears the httpOnly session cookie
    layout.tsx              Root layout
    providers.tsx           TanStack Query + toaster
    robots.ts · sitemap.ts · opengraph-image.tsx      SEO endpoints — see docs/09
  proxy.ts                  Route guard (this is Next 16's name for middleware.ts)
  env.ts                    Server-only env config
  env.public.ts             The NEXT_PUBLIC_ half — what the browser bundle may contain
  api/                      The HTTP plumbing. One pipeline, three transports — see docs/02
    core/                   transport.ts · http.ts
    transports/             direct.ts · app-routes.ts · upstream.ts (named for what they target)
    client.ts               `api`         — browser wiring
    server.ts               `serverApi()` — server wiring, "server-only"
  services/                 The endpoints. Pure: no fetch, no React, no server-only
    auth-api.ts             Session + permissions — copy its shape for a new feature
    registration-api.ts     Send / verify code, register
    google-api.ts           Continue with Google
    app-auth-api.ts · app-registration-api.ts   Calls against THIS app's routes
    apipath.ts · errors.ts · types/ · utils/
  lib/
    auth/                   session · refresh · access-token · permissions · navigation · use-session
    query/                  client.ts · keys.ts
    routes.ts               HOME_PATH, ADMIN_PATH, … — the fixed destinations
    coming-soon.ts          Toast for controls the design has and the API doesn't
  features/
    auth/                   Sign-in and register forms, the auth shell
    home/                   The landing page
    dashboard/              The learner home
    admin/                  The console home
    account/                The signed-in user's own profile query
  components/
    ui/                     shadcn components — generated, don't hand-edit
    form/                   Hand-written compositions of ui/ — the generator can't reach these
    shared/                 Cross-feature composites (rich-text editor, image upload, table cells…)
    brand/ · layout/        Wordmark and Google mark · sidebar, topbar, marketing header/footer
docs/
```

> There are no user/role/permission management screens yet. The .NET API serves the user
> endpoints; see [06-adding-a-feature.md](./06-adding-a-feature.md) to build them.

## Read next

- [02-architecture.md](./02-architecture.md) — how the pieces fit
- [03-nextjs-for-react-devs.md](./03-nextjs-for-react-devs.md) — **start here if Next.js is new to you**
- [04-auth.md](./04-auth.md) — the session and permission model
- [05-data-fetching.md](./05-data-fetching.md) — TanStack Query conventions
- [06-adding-a-feature.md](./06-adding-a-feature.md) — the step-by-step recipe
- [07-api-reference.md](./07-api-reference.md) — the .NET endpoints as they actually behave
- [08-known-issues.md](./08-known-issues.md) — sharp edges, backend gaps, and what to fix
- [09-seo.md](./09-seo.md) — metadata, OG images, robots/sitemap
