# Architecture

## The shape of it

```
                    1. GET /api/auth/token   (once per token lifetime)
Browser  ──────────────────────────────────────────────────────►  Next.js (this app)
         session cookie                                                  │
                                                                         │ reads the httpOnly
                    2. every other call, Authorization: Bearer           │ cookie, rotates it
         ────────────────────────────────────────────────────────►  .NET API  ──►  PostgreSQL
```

Two credentials with two lifetimes, and that split is the whole design:

- The **refresh token** (7 days) lives in an `httpOnly` cookie. No JavaScript can read it, and only
  this Next.js server ever spends it.
- The **access token** (<= 60 minutes) is handed to the browser by `/api/auth/token` and held in
  memory, so every actual data call goes straight to the .NET API.

## Why not proxy every request, which is what this used to do

Until recently the browser called `/api/proxy/*` on this app and the route handler attached the
bearer. The token never existed in client JavaScript at all — a stronger position than today's, and
it was given up on purpose.

**Every request paid for a second server.** Not just a network leg: the API and the site are two App
Services on one shared B1 plan, so the proxy hop competed for the same worker that was rendering the
page. A screen firing six queries paid six of those, against one Node process. The hop was the
largest controllable part of the latency on every screen in the app.

What the change costs, stated plainly: **a page with an XSS bug can now read an access token.** It
gets a bearer good for at most an hour, in that tab, and it cannot obtain the refresh token or
outlive the tab — which is why the token is a module-level variable and never `localStorage`. That
containment is the deal, and `lib/auth/access-token.ts` is where it is kept. Don't weaken it for
convenience.

Two things follow from calling the API cross-origin, both real:

- **CORS is now load-bearing.** The site's origin must be in the API's `Cors:AllowedOrigins`
  (`pipelines/vars/prod.yml` -> `corsAllowedOrigins`; locally, `appsettings.Development.json`). Get
  it wrong and every authenticated screen fails — **and registration with it**, since the two
  verification calls go direct as well — with a console message and no error the page can show. The
  API also sets a 24h preflight max-age — without it the browser re-asks before every request and the
  hop we removed comes back as an `OPTIONS`.
- **The API's origin ships in the bundle.** `NEXT_PUBLIC_API_BASE_URL`, inlined at build time, so it
  cannot be changed on a running App Service. It is deliberately a *different variable* from the
  server's `API_BASE_URL` even where the value matches — see `src/env.public.ts`.

What did **not** change: the calls that create or destroy a session (`/api/auth/signin`,
`/api/auth/register`, `/api/auth/logout`, the Google callback) are still route handlers on this app,
and always will be. Their answer contains a refresh token, and only a server response can put one in
an `httpOnly` cookie. Sign-in and register also return the access token in their body, so the first
call of a fresh session skips `/api/auth/token` entirely.

## Direct is the default; a route handler needs a reason

The rule the above generalizes to, and the one to apply to anything new: **the browser calls the .NET
API directly unless it demonstrably cannot.** Two reasons qualify, both about the `httpOnly` session
cookie that JavaScript can neither read nor write —

1. the response carries a refresh token that has to become that cookie, or the call exists to spend
   or clear it; or
2. the call needs something the browser must not hold: a secret, or state it could be tricked into
   replaying, like the Google OAuth `state`.

Everything else goes direct, on `publicDirectHttp` when it takes no bearer. "It belongs to the same
screen as a call that qualifies" does not count, and used to: `/api/auth/verification/send` and
`/verify` sat behind forwarders purely because `register` needed one, and were moved once that was
recognised as habit rather than a constraint. The full test lives in
[api/core/transport.ts](../src/api/core/transport.ts).

The cost of getting this wrong is quiet in both directions. A needless forwarder does not break
anything; it just spends the shared B1 worker twice per call and leaves a second copy of the request
shape to drift. A missing one breaks outright — and only in the browser console.

## The request path

A component asks for a list — `users` here, the first admin screen still to be built; the calls that
exist today (`api.auth.myPermissions()`, `api.auth.myProfile()`) take the identical path:

```
useUsers()                                    features/users/hooks/…         ← caching, invalidation
  └─ api.users.list(params)                   services/user-api.ts           ← the HTTP contract
      └─ http.get(API_PATH.USERS.LIST)        api/core/http.ts               ← URL, JSON, errors
          ├─ transport.headers()              api/transports/direct.ts
          │   └─ getAccessToken()             lib/auth/access-token.ts       ← cached in memory;
          │                                                                    fetches only if the
          │                                                                    token is gone or stale
          └─ fetch("https://api…/api/users?Page=1", { Authorization: "Bearer …" })
              └─ .NET AuthenticationPreprocessor
                  ├─ validate JWT
                  ├─ load user, reject if inactive
                  └─ resolve permissions from the DB → 200 or 403
```

On a 401 the transport forces one rotation (`POST /api/auth/token`) and retries **once**. A second
401 ends the session and redirects to `/signin` — the reactive half of what the proxy used to do
server-side, moved to the only place that can still do it.

Note the last step. **Authorization is resolved from the database on every single request.** The
JWT carries no role or permission claims. That's a deliberate backend choice with two consequences
worth internalizing:

1. Permission changes take effect immediately, not at token expiry.
2. The frontend cannot learn anything about permissions by decoding the token. It has to ask —
   which is what `GET /api/users/me/permissions` is for.

## One pipeline, three transports

There is a single request pipeline — `api/core/http.ts` — used everywhere. What differs is bundled
into a `Transport` (`api/core/transport.ts`) and handed to it. There are three, each named for what
it **targets** rather than where it runs — two of the three run in the browser:

| | `transports/direct.ts` | `transports/app-routes.ts` | `transports/upstream.ts` |
|---|---|---|---|
| Runs in | Browser | Browser | Next.js server only |
| `baseUrl` | `{NEXT_PUBLIC_API_BASE_URL}/api` | `/api` | `{API_BASE_URL}/api` |
| Reaches | the .NET API, cross-origin | this app's auth routes | the .NET API, server-to-server |
| Used for | everything that **uses** a session | signin / register / logout — **making** one | Server Components, login, refresh |
| Auth header | `Bearer`, from `/api/auth/token` | none | `Bearer`, from the cookie |
| fetch options | `credentials: "omit"`, `cache: "no-store"` | `credentials: "same-origin"` | `cache: "no-store"` |
| Network failure | `status: 0` (`ApiError.isNetwork`) | `status: 0` | `503`, so a Route Handler can re-emit it |
| A 401 means | rotate, retry once, then `/signin` | **wrong password** → do nothing | throw; the caller decides |

Everything else — URL building, `{id}` substitution, JSON encoding, reading the body, envelope
normalization, `parseApiError`, abort passthrough, the single 401 retry — is written once in
`core/http.ts` and shared.

```
src/api/
  core/        transport.ts   http.ts
  transports/  direct.ts      app-routes.ts   upstream.ts   ← upstream.ts is "server-only"
  client.ts    `api`          browser wiring
  server.ts    `serverApi()`  server wiring                 ← "server-only"
```

**Feature services are pure and shared too.** A service exports a `create<Feature>Api(http)` factory
rather than importing a transport, so the same functions serve both sides:

```ts
api.auth.myPermissions()                      // browser — api/client.ts
(await serverApi()).auth.myPermissions()      // server  — api/server.ts
```

`services/auth-api.ts` is the one to read for the shape. Alongside it are only the registration and
Google services — the session layer. Every SkillOS module adds its own `*-api.ts` beside them.

Only two files know which transport is in play: `api/client.ts` and `api/server.ts`. Keeping them as
separate leaves is what stops `server-only` modules from reaching the client bundle.

`server.ts` starts with `import "server-only"`. If a Client Component ever imports it, **the build
fails** rather than quietly shipping `API_BASE_URL` and the *refresh* token handling to the browser.
Same guard on `env.ts`; `env.public.ts` is its deliberately-public counterpart and holds only what
the bundle may contain. The access token crossing that boundary is a decision made once, by
`/api/auth/token`; nothing else may widen it.

## Layers

```
app/               Routing and HTTP only. Pages stay thin; route handlers do auth.
features/          Real screens and their data hooks. One folder per domain area.
lib/               Cross-cutting: API access, auth, query config, SEO. No JSX except hooks.
components/
  ui/              Generated shadcn. Treat as vendored — `shadcn add` overwrites it.
  form/            Hand-written compositions of ui/: Field, InputAffix, PasswordInput,
                   MultiSelect, ChoiceChips, OtpDialog.
  shared/          Cross-feature composites that aren't form controls (StepProgress,
                   RichTextEditor, image upload, table cells).
  brand/           The SkillOS wordmark and the Google mark.
  layout/          App chrome (sidebar, topbar, mobile drawer, marketing header/footer).
```

**Why `components/form/` exists rather than more files in `ui/`.** Everything in `ui/` is generated
and may be replaced by `shadcn add` — which ships its own `field` and `input-group` registry items.
Hand-written compositions live one directory over so the generator can never clobber them. `Field`
also carries `fieldAria()`, which returns the `aria-invalid` / `aria-describedby` pair a control needs
to be wired to its own error message; using one without the other is the easy mistake it prevents.

That collision is not hypothetical: `components/form/input-affix.tsx` is named `InputAffix` and not
`InputGroup` precisely because `ui/input-group.tsx` now exists (the combobox pulls it in) and solves
the opposite problem — it draws the border and hosts a borderless input, where `InputAffix` overlays
icons on a normal bordered `<Input>`. Two components with the same name and opposite anatomies is a
mis-import waiting to happen.

## Before you write a component into a feature folder

A control that a *second* screen could plausibly want does not belong in `features/`. Registration's
OTP dialog, an interest picker and its chip groups all started life feature-local in GetScholify and
all three were wanted again within a screen or two, so the rule is now front-loaded:

1. **Check shadcn first.** `npx shadcn view <name>` before writing anything — this project is on the
   `base-nova` style, so the registry items are Base UI backed and match `@base-ui/react`, which is
   already a dependency. Take the registry item and restyle it; do not reimplement it. A combobox,
   an OTP field and a radio group are each ~150 lines of ARIA and keyboard handling that the
   primitive already gets right, including the parts a hand-rolled version quietly skips (viewport
   flipping, focus restoration, RTL arrows, iOS SMS autofill).
2. **Put the reusable half in `components/`, the page's wording in the feature.** `MultiSelect` takes
   `options`/`max`/`placeholder`; the feature passes its own option list and limit. Nothing in
   `components/` imports from `features/`.
3. **Match the app, not the registry's defaults.** Shared controls carry this app's sizing and tokens
   — `rounded-xl`, 3rem-tall fields, `bg-brand-tint`/`text-primary` chips — so a screen gets the
   house style by using them rather than by re-passing classes.

The dependency direction is `app → features → lib`. Nothing in `lib/` imports from `features/`.
This mirrors the backend's own `Api → Services → Persistance → Domain` rule, for the same reason:
it keeps the graph acyclic and makes it obvious where a thing belongs.

## Why `features/` and not `app/`

Route files stay thin wrappers:

```tsx
// app/(portal)/(learner)/dashboard/page.tsx
export default function Page() {
  return <DashboardPage />;
}
```

The screen lives in `features/dashboard/components/dashboard-page.tsx`. This keeps the `"use client"`
boundary at the components that actually need interactivity rather than at the route, keeps feature
code testable without a router, and means moving a screen to a different URL is a one-line change.

It also leaves the route file free to be a Server Component, which is the only place a `metadata`
export is honoured — see [09-seo.md](./09-seo.md).
