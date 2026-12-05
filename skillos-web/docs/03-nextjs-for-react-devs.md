# Next.js for React developers

You know React. This is the delta — what Next.js adds, what it takes away, and the traps that catch
people carrying SPA habits across. Written against **Next.js 16**, which matters: a lot of tutorials
and AI answers describe Next 13–15 and are now wrong in specific ways flagged below.

## 1. Routing is the filesystem

In a Vite React SPA you'd write routes by hand. Here, folders under `src/app/` **are** the routes.

| Path on disk | URL |
|---|---|
| `app/signin/page.tsx` | `/signin` |
| `app/(marketing)/page.tsx` | `/` |
| `app/(learner)/dashboard/page.tsx` | `/dashboard` |
| `app/(portal)/(admin)/admin/page.tsx` | `/admin` |
| `app/api/auth/signin/route.ts` | `POST /api/auth/signin` |

Special filenames:

- **`page.tsx`** — the screen at that URL. Without it, the folder isn't routable.
- **`layout.tsx`** — wraps every page beneath it. Persists across navigation: our sidebar doesn't
  re-mount when you move between pages, so its state and scroll survive.
- **`route.ts`** — an HTTP endpoint instead of a page. Exports `GET`, `POST`, etc.
- **`loading.tsx`** / **`error.tsx`** — automatic Suspense and error boundaries.

**Route groups** — a folder in `(parentheses)` is organizational and contributes nothing to the URL.
`app/(learner)/dashboard/page.tsx` serves `/dashboard`, not `/learner/dashboard`.
`(portal)` gives the admin and institute console one shared layout (sidebar and topbar), `(learner)`
does the same for the learner screens (`components/layout/learner-shell.tsx`), `(marketing)` gives
the public pages a header and footer, and `/auth` sits outside all of them so the sign-in screen has
none. Screens with their own full-screen chrome — course details, the problem-solving editor, the
collaborative workspace, onboarding — also sit outside the groups on purpose.

A learner page never wraps itself in `<StudentPageLayout>` — the group layout already did, and a
second one would nest a whole shell inside the first. To customise the topbar, use
`useLearnerHeader({ headerLeft })` or `useLearnerSearch(placeholder)` from `learner-shell.tsx`.

Each group has a `loading.tsx`, so a click swaps the content area for a skeleton immediately while
the shell stays put.

**Dynamic segments** — `[id]` captures one segment, `[...path]` captures the rest of them. Our proxy
uses `[...path]` so a single file handles every API route.

## 2. Server Components — the big one

**Every component is a Server Component by default.** It runs on the server, its output is streamed
to the browser, and its code is never sent. That's why a Server Component can be `async` and talk
straight to a database.

`"use client"` at the top of a file opts into what you already know: state, effects, event
handlers, browser APIs.

```tsx
// Server Component (no directive) — runs on the server
export default async function Page() {
  const data = await getSomethingFromTheServer();
  return <div>{data.title}</div>;
}
```

```tsx
"use client";
// Client Component — runs in the browser, like every React component you've written
export function Counter() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>{n}</button>;
}
```

**You'll need `"use client"` for:** `useState`, `useEffect`, `useRef`, any `onClick`/`onChange`,
`window`/`localStorage`, and any hook library — including TanStack Query.

**The rule that trips people up:** `"use client"` marks a *boundary*, not a file. Everything
imported by a Client Component becomes client code too, transitively. So one stray `"use client"`
near the top of your tree pulls the whole app into the browser bundle and you lose the benefit
silently — nothing errors, your bundle just gets big. Push the directive **down**, as close to the
interactivity as possible.

In this codebase a lot is a Client Component, because it's an authenticated dashboard where the
.NET API owns the data — there's less for the server to render. That's a legitimate choice, not
laziness. But the boundary is placed deliberately, not skipped:
`app/(learner)/dashboard/page.tsx` is a Server Component (so it can export `metadata`)
rendering `<DashboardPage />`, which opts into `"use client"` because it reads the session. Same in
the shell — `app-sidebar.tsx` is a Server Component with two client children, so the wordmark and
frame arrive in the first HTML response and cost the browser nothing.

### Static by default — never `force-dynamic` a shell

A page that only renders client components is identical for every visitor, so Next prerenders it at
build time and serves it from cache. **Don't add `export const dynamic = "force-dynamic"` or
`revalidate = 0` to make it "always fresh"** — the data is fetched by the browser anyway, and the
export only moves the render onto the shared B1 worker for every page view. That is exactly what
made `/auth` measure 2-4 s to first byte in production while the same page in GetScholify, without
the export, was a cache hit in ~0.2 s.

A route becomes dynamic on its own when it needs to — reading `cookies()`, `headers()` or
`searchParams`, a `[param]` segment without `generateStaticParams`, or a `cache: "no-store"` fetch.
Only route handlers and pages that fetch per-request data on the server (`/courses/[slug]`,
`/passport/[handle]`) declare it explicitly. `next build` prints `○` (static) or `ƒ` (dynamic) per
route; check it when adding a page.

## 3. Request APIs are async — and in 16 that's mandatory

`cookies()`, `headers()`, `params`, and `searchParams` are all Promises now. Next 15 allowed sync
access with a warning; **Next 16 removed it**. If you find a tutorial doing `const { id } = params`,
it's out of date.

```ts
// Correct
const store = await cookies();
const { path } = await ctx.params;

// Next 14 style — throws in 16
const store = cookies();
const { path } = ctx.params;
```

## 4. `middleware.ts` is now `proxy.ts`

**This is new in Next 16 and nearly everything written before it is wrong.** The file is `proxy.ts`
and the exported function is `proxy`, not `middleware`:

```ts
// src/proxy.ts
export function proxy(req: NextRequest) { … }
```

The old names still work but are deprecated. Config flags renamed too
(`skipMiddlewareUrlNormalize` → `skipProxyUrlNormalize`). Its runtime is always Node.js and can't
be configured — which is why `lib/auth/session.ts` can use `Buffer` from there.

Ours is at [src/proxy.ts](../src/proxy.ts): it redirects signed-out users to `/signin`. Read the
comment at the top — it is **not** a security boundary, and it's important you understand why.

## 5. Route handlers are your backend

`app/api/**/route.ts` gives you real server endpoints in the same project. Export a function per
HTTP method:

```ts
export async function POST(req: NextRequest) {
  const body = await req.json();
  return NextResponse.json({ ok: true });
}
```

This is what makes the httpOnly cookie possible — only a server can set one.

## 6. Traps that come from SPA habits

### Never create a QueryClient at module scope

```ts
// WRONG — one client shared by every user of the server process
const queryClient = new QueryClient();

// RIGHT — one per browser
const [queryClient] = useState(makeQueryClient);
```

On the server, module scope is shared across **all requests and all users**. A module-level
QueryClient means one user's cached data can be served to another. This is the most dangerous
instinct to carry over from SPA code, because it works perfectly in development with one user and
leaks in production. See [src/app/providers.tsx](../src/app/providers.tsx).

The same reasoning applies to any module-level mutable state: a cache, a `let currentUser`, an
array you push to. On a server, that's shared by everyone. (The one deliberate exception in this
codebase is `lib/auth/refresh.ts`, which is keyed by refresh token precisely so it can't cross
users — read the comment there.)

### `useSearchParams` needs a Suspense boundary

Without one, Next opts the whole route out of static rendering and warns at build. See
[src/app/signin/page.tsx](../src/app/signin/page.tsx), where the boundary is what keeps a page that
reads `?next=` statically prerenderable.

### `window` doesn't exist on the server

Even in a Client Component, the first render may happen on the server. Reach for `window` inside
`useEffect`, or guard with `typeof window !== "undefined"`.

### Environment variables are server-only unless prefixed

`process.env.FOO` is server-only. `NEXT_PUBLIC_FOO` is inlined into the browser bundle at build
time — anyone can read it. **Never put a secret behind `NEXT_PUBLIC_`.** This app has zero
`NEXT_PUBLIC_` variables, and that's deliberate.

### `<Link>`, not `<a>`

`<a>` triggers a full page reload, dropping the entire query cache. Use `next/link`. The one place
we deliberately want that reload is logout — see `useLogout` in
[src/lib/auth/use-session.ts](../src/lib/auth/use-session.ts).

## 7. shadcn/ui uses Base UI now, not Radix

If you've used shadcn before, or read almost any shadcn tutorial: **`asChild` no longer exists.**
shadcn migrated to Base UI, which uses a `render` prop:

```tsx
// Old (Radix)
<DropdownMenuTrigger asChild>
  <Button>Open</Button>
</DropdownMenuTrigger>

// Current (Base UI)
<DropdownMenuTrigger render={<Button>Open</Button>} />
```

`src/components/ui/*` is **generated code you own**. Edit it freely; it isn't a dependency. Add
more with `bun x shadcn@latest add <name>`.

## 8. The React Compiler is on

Next 16 ships the React Compiler, which auto-memoizes. Two consequences:

- You rarely need `useMemo`/`useCallback` by hand. Existing ones are harmless.
- Some libraries defeat it. `react-hook-form`'s `watch()` returns a new function every render, so
  the compiler bails on the whole component. Use `useWatch` instead — `bun run lint` will tell you.

## 9. Mental model summary

| React SPA | This app |
|---|---|
| `react-router` config | Folders under `app/` |
| Every component is client | Server by default; `"use client"` to opt in |
| `import.meta.env.VITE_*` | `process.env.*` (server) / `NEXT_PUBLIC_*` (browser) |
| `axios` + interceptor for auth | `apiClient` + the proxy route handler |
| Token in `localStorage` | httpOnly cookie the browser can't read |
| `vite build` | `bun run build` (typechecks too) |
