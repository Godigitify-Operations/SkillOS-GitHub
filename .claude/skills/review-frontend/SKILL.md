---
name: review-frontend
description: Review SkillOS frontend code (skillos-web — Next.js App Router, React 19, TypeScript, TanStack Query, react-hook-form + zod, shadcn/Base UI, Tailwind 4) for correctness, the API/transport layering, auth safety, accessibility, SEO and maintainability. Use when reviewing UI features, PR diffs, pages, hooks, or component changes under skillos-web/.
argument-hint: [file-or-feature-path]
---

# Frontend Code Review — SkillOS Web

You are performing a thorough code review of **skillos-web** (`skillos-web/`): Next.js 16 App Router, React 19, TypeScript, TanStack Query, react-hook-form + zod 4, `sonner` toasts, shadcn (`base-nova` style, Base UI primitives), Tailwind 4, `bun`.

## Read first

1. `skillos-web/AGENTS.md` — **this is not the Next.js you know.** For any Next-specific API or file convention in the diff (routing, `metadata`, route handlers, caching, `proxy.ts`), check the matching guide in `skillos-web/node_modules/next/dist/docs/` before calling something wrong *or* right.
2. The docs that govern what's under review (they are authoritative; cite them when flagging a deviation):

| Area | Doc |
|---|---|
| Layers, transports, direct-vs-route-handler rule | `docs/02-architecture.md`, `src/api/core/transport.ts` |
| Auth, tokens, cookies | `docs/04-auth.md` |
| Services, hooks, query keys | `docs/05-data-fetching.md`, `docs/06-adding-a-feature.md` |
| Endpoint contracts | `docs/07-api-reference.md` |
| Known sharp edges | `docs/08-known-issues.md` |
| SEO / metadata / structured data | `docs/09-seo.md` |

(`docs/` here means `skillos-web/docs/`. Backend contract questions: root `CLAUDE.md` and `docs/*.md`.)

## Target

Review: **$ARGUMENTS**

If no argument is provided, review everything changed under `skillos-web/` (`git diff HEAD`, or `git diff main...HEAD` on a feature branch). Skip `node_modules`, `.next`, `bun.lock`, `tsconfig.tsbuildinfo`, and `src/components/ui/*` (generated shadcn — vendored; only flag edits that `shadcn add` would silently overwrite).

---

## Project conventions (hard rules — enforce)

- **Dependency direction is `app → features → lib`.** Nothing in `lib/` imports from `features/`; nothing in `components/` imports from `features/`.
- **Three layers, three rules.** Components never call `api`/`fetch`/a service directly — they use hooks (in practice `features/<area>/data/queries.ts`, or `hooks/`/`use-*.ts` files in older features — follow the feature's own layout). Hooks never build URLs — they call a `services/<feature>-api.ts` method. Services never know about React (no hooks, cache, query keys, `server-only`).
- **Services are factories over `Http`** (`create<Feature>Api(http)`), wired in `api/client.ts` — `api` (bearer, `directHttp`) or `publicApi` (no credential, `publicDirectHttp`) — and in `api/server.ts` when a Server Component needs it. Paths live in `services/apipath.ts` (no leading slash, no `/api` prefix, id-scoped paths spell `{id}`).
- **Direct is the default.** The browser calls the .NET API directly. A Next.js route handler under `src/app/api/` (today: `auth/{signin,register,token,logout,google}` and `knowledge-hub/newsletter`) is justified **only** if it must write/spend/clear the httpOnly refresh cookie or hold something the browser must not (a secret, OAuth `state`). "It shares a screen with one that qualifies" is not a reason. A new forwarder needs that justification in the diff. `register` is deliberately withheld from `publicApi` — don't expose it there.
- **`src/proxy.ts` is the route guard** (Next 16's `middleware`). A new route is only reachable signed-out if it is listed in `PUBLIC_PATHS` / `MARKETING_PATHS` (exact match) or covered by the per-record marketing prefix; a new public page missing from it silently redirects visitors to sign-in. It is a UX guard, not a security boundary.
- **Query keys come from `lib/query/keys.ts`** (`queryKeys.x.list(params)`), hierarchical; never an inline array literal.
- **Thin route files.** `src/app/**/page.tsx` renders a feature component and exports `metadata`; real work lives in `features/<area>/components`. Push `"use client"` down to the component that needs interactivity — not on layouts/pages that could stay Server Components.
- **Shared controls go in `components/`, not `features/`.** Check shadcn first (`npx shadcn view <name>`), take the registry item and restyle it (`rounded-xl`, 3rem fields, `bg-brand-tint`/`text-primary`); don't hand-roll a combobox/OTP/radio/select. Hand-written compositions go in `components/form/` or `components/shared/`, **never** edited into `components/ui/`. Avoid names colliding with generated ones (`InputAffix` vs `InputGroup`).
- **Kebab-case file names** everywhere in `src/` (`provider-table.tsx`, `use-session.ts`); components PascalCase; hooks `use…` camelCase; a component never starts with `use`.
- **Option lists come from the API, not hard-coded** — fields of study (`GET /api/fields-of-study`), providers (`GET /api/providers`). Closed backend enums live in `services/types/enums.ts`, mirroring the .NET integer values exactly.
- **India-only audience.** No country pickers; don't add multi-country UI or scatter "India" assumptions as literals.
- **Identity-scoped data is resolved by the backend** from the token. The client never sends a user/student id for "me" endpoints (`/api/onboarding`, `/api/users/me/*`).
- **Backend rules are mirrored, not trusted.** Zod schemas replicate the API's validation (lengths, required, conditional rules) for fast feedback; the same rule is not duplicated in three places (see `onboarding/marks.ts` — one predicate used by the step, the validator, and the payload builder).
- **Permission checks hide UI; they don't secure it.** Gate with `useSession().can(MenuType.X, PermissionType.Y)` / `canSeeMenu`, driven by the `MenuType` integers that match the backend — never a parallel string list.

---

## Review checklist

For each issue found, output:

> **[SEVERITY]** `File:Line` - Description of the issue and how to fix it.

Severity levels: `CRITICAL` | `WARNING` | `SUGGESTION`

Only report what you verified in the code. **The project has no automated tests, by decision** — never ask for tests or flag missing coverage; a change that adds test files (`*.test.ts(x)`, `*.spec.ts(x)`) or a test runner (Vitest, Jest, Playwright) is a finding (`WARNING`): ask for it to be removed.

### 1. Architecture & layering

- [ ] Layer rules above respected (component → hook → service → `http`); no `fetch`/`axios` in components or hooks; no URL strings built outside `API_PATH`.
- [ ] New endpoint wrapped in `create<Feature>Api(http)` and registered in **both** `api/client.ts` and `api/server.ts` (only if the server uses it).
- [ ] New route handler under `src/app/api/` has a qualifying cookie/secret reason; otherwise it should be a direct call (`publicDirectHttp` if unauthenticated).
- [ ] Types: shared contract types in `services/types/*`; feature-only types beside their service/feature; mirror the .NET DTOs (camelCase, enums as integers, `string` dates).
- [ ] No duplicated helpers/constants across features that belong in `lib/` or `components/`; no per-feature copy of a shared control.
- [ ] Page-level logic that is non-trivial lives in a co-located hook/`data/` module rather than a 400-line component.
- [ ] Dead code removed (unused exports, props nobody passes, commented blocks). Fixtures/demo (`features/*/data/fixtures.ts`, `features/*/demo/`) are legitimate **only** as placeholders for an endpoint that doesn't exist yet, swapped in one file (`data/queries.ts`); flag fixtures still feeding a screen whose real endpoint is live, and demo data leaking outside demo mode.
- [ ] Docs updated when a documented flow changed (`skillos-web/docs/*.md`, root `CLAUDE.md`).

### 2. React & Next.js correctness

- [ ] Hooks at top level, correct dependency arrays, no stale closures in async handlers.
- [ ] Derived state computed, not duplicated in `useState` + `useEffect`.
- [ ] Stable list keys (ids, not indexes, for reorderable/filterable lists).
- [ ] Server vs Client boundary: no browser-only API (`window`, `localStorage`, `document`) in Server Components or during render; no `server-only` module (`api/server.ts`, `env.ts`, `api/transports/upstream.ts`) imported from a Client Component; no hydration mismatch (`Date.now()`, `Math.random()`, locale-dependent formatting during render).
- [ ] Server-fetched data on public pages uses `serverApi()`; client-only data uses hooks. Loading/streaming uses skeletons (`skeleton-screen`) that match the final layout (no CLS).
- [ ] `useSearchParams`/`useRouter` usage compatible with the Next 16 docs (Suspense boundaries where required).
- [ ] Next-specific APIs verified against `node_modules/next/dist/docs/`, not memory.

### 3. TanStack Query & API usage

- [ ] Query keys from `queryKeys` (inline array literals are a drift risk — flag new ones); params object in the key is the same value passed to the service (no key/fn drift).
- [ ] `queryFn` forwards `signal`; list queries use `placeholderData: (prev) => prev` where paging/sorting would otherwise flash empty.
- [ ] Mutations invalidate exactly what they change (`lists()` and the affected `detail(id)`); several writers touching the same keys share one invalidation helper.
- [ ] `select` unwraps the `{ data }` envelope in the hook, not in components.
- [ ] Loading, error, **and empty** states handled for queries; pending/disabled + error toast for mutations.
- [ ] No retry loops or request storms: `enabled` guards on dependent queries, debounced search (`lib/use-debounced-value.ts`) with a minimum-length floor, reset to page 1 when a filter/sort changes.
- [ ] Pagination, sort and filters are **server-driven** for catalogue-sized lists (the API supports `?col=v1,v2`, `from..to` ranges, dotted keys); no fetching all rows to filter client-side. Query params match the backend's accepted names/casing.
- [ ] Errors surface via `services/errors.ts` (`ApiError`, `ErrorCode`, `getErrorMessage(error, fallback)`, `isApiError`, `isAbortError`); server field errors are applied to the form with `applyApiFieldErrors` (`components/form/api-field-errors.ts`); "expected" statuses such as 404 `ONBOARD_001` are handled as signals, not toasts. Error codes the UI branches on must exist in `ErrorCode` and match the backend `ErrorCodes.cs`.
- [ ] No `any`/weakened response typing on API calls.

### 4. Forms & validation

- [ ] react-hook-form + zod (`@hookform/resolvers`) schema; required fields and bounds mirror the backend validators (cross-check the corresponding .NET `*Validator`).
- [ ] Conditional rules implemented once and reused (hide → require → null-on-send), so a hidden field can never be posted.
- [ ] **Replace semantics respected**: update payloads send *every* field the API treats as required (omitted = erased). Optional fields send `null`, not `""`/`undefined`, where the API expects absence.
- [ ] Submit prevents double-submit (disabled while pending), edit forms reset with the fetched entity (`reset(defaults)`), add forms reset on close.
- [ ] Uploads use `FormData` with field names matching the backend command property (e.g. provider logo), files typed `File | null`, with client-side type/size checks mirroring the server.
- [ ] Enum selects whitelist values with a fallback instead of blind `as` casts.
- [ ] Phone/email/OTP inputs use proper `type`/`inputMode`/`autoComplete` (`one-time-code` for OTP).

### 5. Auth, security & data safety  (highest-risk area)

- [ ] **Access token stays in memory** (`lib/auth/access-token.ts`) — never `localStorage`/`sessionStorage`/cookies readable by JS, never logged, never put in URLs or React state that is serialised. The refresh token never reaches the browser.
- [ ] No weakening of the transport rules: `directHttp` is `credentials: "omit"`; the 401 policy (rotate once, retry once, then `/signin`) is not duplicated or bypassed; no hand-rolled `fetch` with an `Authorization` header.
- [ ] **No secrets in `NEXT_PUBLIC_*`** or anywhere in the client bundle. `NEXT_PUBLIC_*` is baked at build time — a change that assumes it can be switched on the App Service at runtime is wrong. Server-only config is read through `src/env.ts` (`server-only`), public through `src/env.public.ts`.
- [ ] `dangerouslySetInnerHTML`: allowed for (a) JSON-LD — own static copy may use `JSON.stringify`, but anything from an API response must be escaped (`<`, U+2028/9) before injection; and (b) article bodies, which are sanitised **server-side** by `ArticleBodySanitizer`. New rich-text content/tags/embeds must stay within that allow-list (see `rich-text-extensions.ts`, `lib/video-embed.ts`) — the editor may not emit markup the API strips or, worse, one the API allows unreviewed. Any other use is `CRITICAL` until proven safe.
- [ ] URLs: ids/slugs encoded or validated before going into paths/queries; redirect targets (`?next=`, OAuth `state`/return URLs) validated as same-origin relative paths (no open redirect).
- [ ] External links use `rel="noopener noreferrer"`; user-supplied URLs are scheme-checked (`http(s)` only) before rendering as `href`/`src`.
- [ ] Permission-gated UI: hiding is only a convenience — flag any code that treats the client check as the security boundary, and any screen reachable by route that assumes the nav hid it (use `access-gate`/session checks).
- [ ] No tokens, PII, OTP codes or raw server error bodies in `console.*`, toasts, or analytics.
- [ ] Google Maps/Places key is the restricted browser key via `NEXT_PUBLIC_*` only; the UI degrades to a plain text field when it is absent.

### 6. UX & accessibility

- [ ] Interactive controls are real `button`/`a`/Base UI primitives — keyboard operable, visible focus, correct roles; no clickable `div`s.
- [ ] Labels associated with inputs; errors wired with `aria-invalid`/`aria-describedby` via `Field`/`fieldAria()`; icon-only buttons have `aria-label`.
- [ ] Dialogs/sheets trap focus, close on Esc, reset state on close; destructive actions behind a confirm dialog.
- [ ] Toasts (`sonner`) are clear and actionable; success toasts prefer the server `message` with a fallback; errors surface the parsed API message.
- [ ] Responsive at phone widths (students are mobile-first); tables degrade or scroll intentionally; no horizontal page scroll.
- [ ] Empty/loading/error states exist for every data view; skeletons match layout.
- [ ] Colors/radii/spacing use theme tokens (`bg-brand-tint`, `text-primary`, `var(--…)`); no raw hex `bg-[#…]`; dark mode not broken if the screen supports it. Contrast stays accessible.

### 7. SEO & metadata (public/marketing routes)

- [ ] Public routes export `metadata`/`generateMetadata` with a title **without** the brand (the root `title.template` adds `| SkillOS`); canonical, description, and Open Graph set where `docs/09-seo.md` expects.
- [ ] Public content is server-rendered (not client-fetched behind a spinner) so crawlers see it; new public routes are in `app/sitemap.ts` and `proxy.ts`'s public lists; a new session-gated route prefix under `app/(portal)/(admin|student)` is added to `robots.ts`'s `disallow` list (today only `/api/`, `/auth/`, `/users`) to avoid crawl-budget waste on redirects to `/signin`.
- [ ] Structured data (JSON-LD) matches the visible content; images have `alt` and dimensions. `next.config.ts` configures no `images` hosts, so a new remote `next/image` source needs that config (or a plain `<img>` with explicit size).

### 8. Performance & maintainability

- [ ] Stable references: module-scope `as const` option arrays, column configs, default params — not recreated each render and fed into query keys.
- [ ] Large lists virtualised or paginated server-side (`@tanstack/react-virtual` / `pagination-bar`); expensive derivations memoised only where measured/obvious; no N+1 client joins when the list endpoint can return the fields.
- [ ] Heavy client-only dependencies (TipTap editor, maps, carousels, charts) are dynamically imported and not pulled into public pages that don't use them.
- [ ] `next/image`/fonts used rather than raw `<img>`/`@import` for above-the-fold assets.
- [ ] No mojibake (`â€"`, `â€¦`); files UTF-8 without BOM.

### 9. TypeScript quality

- [ ] No implicit/explicit `any`; casts (`as`) are minimal and justified; `unknown` + narrowing for caught errors.
- [ ] Null/undefined handled (`string | null` from the API is not rendered raw or `.toLowerCase()`'d blind).
- [ ] Discriminated unions/type guards where response shapes vary; enum types come from `services/types/enums.ts`.
- [ ] Every component with props has a declared props type; reusable types aren't redeclared per file.
- [ ] Function signatures precise; exhaustive `switch` on enums.

### 10. Verification expected from the author

- [ ] `bun run lint` and `bun run build` (which type-checks) are clean for the change — ask for evidence if the PR is large; a green build only proves it compiles, so for UI changes expect it to have been exercised in the browser (create/edit/delete + reload).

---

## Output format

After the checklist, output a summary:

```markdown
## Review Summary

**Critical issues:** N
**Warnings:** N
**Suggestions:** N

### Must fix before merge

- ...

### Should fix soon

- ...

### Nice to have

- ...
```

If nothing was found in a category, say so briefly rather than inventing issues.
