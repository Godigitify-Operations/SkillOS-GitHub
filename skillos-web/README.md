# SkillOS Web

Next.js 16 frontend for the Techlearns SkillOS .NET API. Product scope is in the developer
specification at the repo root: `docs/Techlearns_SkillOS_and_Skill_Passport_Developer_Specification.pdf`.

**New to Next.js?** Read [docs/03-nextjs-for-react-devs.md](./docs/03-nextjs-for-react-devs.md)
first. It's written for people who know React and covers only the delta — including the things that
changed in Next 16 and that most tutorials still get wrong.

## Quick start

```bash
bun install
# create .env.local — see docs/01-getting-started.md for the three variables
bun dev                       # http://localhost:3000
```

The API must be running too, in another terminal:

```bash
cd .. && dotnet run --project SkillOS.Api      # http://localhost:5000
```

`SkillOS.Api/Properties/launchSettings.json` sets the environment and port — see
[docs/01-getting-started.md](./docs/01-getting-started.md).

The public landing page is [/](http://localhost:3000/). It is the only URL both signed-in and
signed-out visitors can reach; everything else is one or the other.

Sign in at [/signin](http://localhost:3000/signin). Seeded admin: `admin@techlearns.com` /
`Admin#SkillOS@2026` — the form labels it "Email address", but the API field is **`userName`**, which
here happens to look like an email. See [docs/04-auth.md](./docs/04-auth.md).

## Stack

Next.js 16 (App Router) · React 19 · TanStack Query v5 · shadcn/ui (Base UI) · Tailwind v4 ·
zod v4 · react-hook-form · Bun

## The one thing to understand

Two credentials, two lifetimes. The **refresh token** lives in an `httpOnly` cookie that only this
Next.js server reads and rotates. The **access token** (≤ 60 min) is handed to the browser by
`/api/auth/token` and held in memory, so every data call goes **straight to the .NET API**.

```
Browser ──cookie──► Next.js /api/auth/*          (sign in, register, token, logout)
Browser ──Bearer──► .NET API ──► PostgreSQL      (everything else)
```

Read [docs/02-architecture.md](./docs/02-architecture.md) for why.

## Docs

| | |
|---|---|
| [01-getting-started.md](./docs/01-getting-started.md) | Setup, scripts, layout |
| [02-architecture.md](./docs/02-architecture.md) | How the pieces fit, and when a route handler is justified |
| [03-nextjs-for-react-devs.md](./docs/03-nextjs-for-react-devs.md) | **Start here if Next.js is new** |
| [04-auth.md](./docs/04-auth.md) | Session, refresh rotation, permissions |
| [05-data-fetching.md](./docs/05-data-fetching.md) | TanStack Query conventions |
| [06-adding-a-feature.md](./docs/06-adding-a-feature.md) | The step-by-step recipe |
| [07-api-reference.md](./docs/07-api-reference.md) | The .NET endpoints as they actually behave |
| [08-known-issues.md](./docs/08-known-issues.md) | Sharp edges and backend gaps |
| [09-seo.md](./docs/09-seo.md) | Metadata, OG images, robots/sitemap — and four ways to break them |

## Scripts

```bash
bun dev            # dev server
bun run build      # production build (typechecks too) — run before pushing
bun run lint       # eslint
bun x tsc --noEmit # typecheck only
```

## Status

The platform layer is in place, cloned from GetScholify's architecture:

- **Auth** — sign in, register with an emailed six-digit code, Continue with Google, sign out.
- **Shell** — one portal layout for learners and admins. The sidebar is built from
  `GET /api/users/me/permissions`, so a role grant changes the navigation with no deploy.
- **Screens** — `/` landing page, `/dashboard` (learner home, empty states until the learning modules
  have APIs), `/admin` (one card per console menu the user holds).

Not built yet: the SkillOS learning modules (pathways, practice, labs, assessments, projects,
Skill Passport), the user/role/permission admin screens (the API already serves users), and campus
logins. A menu the API returns before its page exists renders as "coming soon" — add the route to
`src/components/layout/implemented-routes.ts` when the page lands.
