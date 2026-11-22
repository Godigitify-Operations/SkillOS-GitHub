# Known issues and sharp edges

Found while reading the backend to build this frontend. Recorded so nobody has to rediscover them.

## Backend changes made for this frontend

Two additions to the .NET side, because the frontend was unbuildable without them:

### `GET /api/auth/me/permissions` (new)

There was **no way for a client to learn its own permissions.** The JWT carries no role or
permission claims by design, and no endpoint exposed them — so a permission-driven sidebar or route
guard was impossible. `/api/auth/me` returns role *names* only, not menus or permissions.

The new endpoint returns the caller's effective menu+permission set. Its handler
(`GetMyPermissionsHandler`) deliberately mirrors `AuthenticationPreprocessor.CheckPermissionsAsync`.
**If those two ever disagree, the UI will offer actions the API then rejects.** Change them
together.

### `[SkillOSAuthenticated]` (new)

The auth model had only two tiers: anonymous, or "requires a specific menu permission". There was no
"any signed-in user" tier — which is exactly what a *"what may I do?"* endpoint needs, since it must
work for users with no permissions at all.

`[SkillOSAuthenticated]` validates the token and populates `UserContext`, then runs no permission
check. It's for identity-scoped endpoints **only**, and they must resolve the caller from
`UserContext`, never from a request parameter. Putting it on an endpoint that takes an `Id` would
let any authenticated user read anyone's data.

`AuthenticationPreprocessor` gives `[SkillOSAccess]` precedence if both are somehow present, so
the new attribute can't weaken an endpoint that declares a permission.

## Worth fixing in the backend

### ~~`/api/auth/me` requires `ManageUsers/View`~~ — fixed

It is `[SkillOSAuthenticated]` now, and the sidebar's profile card reads it for the email.

### ~~`errors` has two different types~~ — fixed

The API used to emit three error shapes. It now emits one, `ApiErrorResponse`:

- `Program.cs` sets `c.Errors.ResponseBuilder` → request validation uses the standard envelope
  instead of the FastEndpoints field-keyed dictionary (`ValidationErrorResponseBuilder`).
- `AuthenticationPreprocessor` builds `ApiErrorResponse` for 401/403 instead of an anonymous
  `{ success = false, … }` object.
- The endpoint configurator declares `Produces<ApiErrorResponse>(401/403)` for every protected
  endpoint, so Swagger stops implying authentication can't fail.

Still dead code: `GlobalExceptionHandlingMiddleware.HandleValidationException` — no MediatR
`ValidationBehavior` is registered, so `ValidationException` is never thrown, and FastEndpoints
validates before the handler anyway.

### `Filters[RoleId]` instead of `?roleId=`

`SearchQueryFilterExtensions.PromoteUnknownQueryKeysToFilters` exists to make the flat form work but
**is never called anywhere in the solution**. So `?roleId=x` is silently ignored — you get an
unfiltered list rather than an error, which reads as "filtering is broken".

### No multipart bodies

`api/core/http.ts` JSON-stringifies every body and sets a JSON content type, so a `FormData` would
go out as `{}`. It deliberately has no `postForm`. No endpoint takes a file today; when one does,
add a path that passes the body through untouched and lets the browser set the boundary itself.

(This used to be a limitation of the `/api/proxy` route, which re-parsed the body as JSON on its way
through. The proxy is gone — the browser calls the API directly — but the pipeline's assumption
about bodies outlived it.)

### `SortBy` fails silently

An unrecognized `SortBy` falls back to `createdAt desc` instead of erroring, so a typo looks like
"sorting doesn't work".

### ~~No `launchSettings.json`~~ — fixed

`SkillOS.Api/Properties/launchSettings.json` now sets `ASPNETCORE_ENVIRONMENT=Development` and
pins `http://localhost:5000`, matching `API_BASE_URL` in `.env.local`. Plain `dotnet run --project
SkillOS.Api` is enough; no environment variables to remember, and the port can't drift from the
one this app points at. There's still no Docker file.

### A 401 from a missing or invalid token has an empty body

Verified against the running API: `GET /api/users` with no token answers `401` with
`Content-Length: 0` and `WWW-Authenticate: Bearer`. That response comes from ASP.NET's JWT
middleware, which rejects the request before `AuthenticationPreprocessor` ever runs — so the
pre-processor's 401 path only fires for a token that passes signature validation but fails its
checks (unknown or inactive user). 403s always come from the pre-processor and do carry the
envelope.

Nothing breaks: `parseApiError` falls back to a status-based message for a bodyless response. But if
you want 401s to carry an error code, add a `JwtBearerEvents.OnChallenge` handler in `Program.cs`
that writes an `ApiErrorResponse`.

### ~~CORS points at the wrong port~~ — fixed, and now load-bearing

`Cors:AllowedOrigins` used to be `["http://localhost:5173"]` — Vite's default, from an example
config, harmless while the browser never called the API. It is `["http://localhost:3000"]` now,
because the browser does.

The thing to know: `AllowedOrigins` in the committed `appsettings.json` is still empty, so **every
deployed environment must set it explicitly** (`corsAllowedOrigins` in `pipelines/vars/<env>.yml`,
written by the pipeline's backend stage). Miss it and the site loads, signs in, and then fails every
authenticated call — with nothing in the API's logs, because a preflight the API rejects is a
perfectly ordinary 204 as far as it is concerned.

### Route precedence

`GET /api/courses/university` vs `GET /api/courses/{slug}` — ASP.NET prefers the literal segment,
so a course whose slug is `university` can never be opened by slug. Nothing reserves that word in
slug generation yet. (The old `GET /api/users/profile` alias had the same clash with
`/api/users/{id}`; it was removed when every endpoint was cut down to one route, and departments
moved from `/api/institute/courses/departments` to `/api/institute/departments` for the same reason.)

### `ApiResponse` constructor silently discards errors

`ApiResponse.cs` has a constructor taking `List<SkillOSError>` that ignores them. Unused, but a
trap waiting for someone.

### Swagger is live in production

`/swagger` is registered with no `IsDevelopment()` guard.

### Seeded admin password

`admin@techlearns.com` / `Admin#SkillOS@2026` is in `CLAUDE.md` and in the seed. Change it before
any non-local deployment.

## Frontend limitations

### There is no roles endpoint

`GET /api/roles` does not exist, so nothing can list the roles that may be assigned to a user.

The Users screen worked around this by deriving the assignable set from the distinct roles observed
on users **already in the current page of the list** — which meant a role nobody currently held
could not be assigned at all. That screen has since been removed, so the workaround is gone with it;
the gap in the API is not. Anything that needs to assign a role will hit this again, and the honest
fix is the endpoint, not another inference.

### Refresh single-flight is per-process

`lib/auth/refresh.ts` dedupes concurrent refreshes in an in-memory map. Across multiple Next.js
instances, two requests could still race at token expiry and cost one spurious re-login. The window
is ~1 second; move the map to Redis if it ever shows up in practice.

### No "sign out everywhere"

The API has no revoke endpoint, so logout is local to the browser. See
[04-auth.md](./04-auth.md#sign-out).

### Menus with no screens

Roles, Menus, Modules, Permissions and ActivityLog are seeded and permitted, but have no endpoints.
The sidebar shows them disabled with a "Soon" badge (`implemented: false` in
`lib/auth/permissions.ts`) rather than hiding them, since the permission is real even though the
screen isn't.
