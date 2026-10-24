# Data fetching

All server state goes through **TanStack Query**. No `useEffect(() => { fetch(...) }, [])`.

## The layers

```
Component
  └─ useUsers(params)        features/users/hooks/…   ← hooks: caching, invalidation
      └─ api.users.list(p)   services/user-api.ts     ← the feature's HTTP contract
          └─ http.get(path, params) api/core/http.ts                ← URL, JSON, errors, envelope
              └─ Transport                                          ← baseUrl, auth, 401 policy
                  └─ {API}/api/users?…    the .NET API       ← direct, Bearer attached
```

`users` is illustrative — those endpoints do not exist yet. The only feature service in the
repo today is `services/auth-api.ts`, and `lib/auth/use-session.ts` is a worked example of the hook
layer over it. Everything below applies unchanged whatever the noun is.

Three rules hold this together:

- **Components never call `api` or `fetch`.** They use hooks.
- **Hooks never build URLs.** They call a feature service method.
- **Feature services never know about React.** No hooks, no cache, no query keys.

Each layer is then reviewable on its own: caching lives in one file per feature, and the HTTP
contract lives in another.

## One layer, two callers

The stack above is the *browser's* wiring. The same feature services also run on the Next.js server:

```ts
api.auth.myPermissions()                   // client component / hook
(await serverApi()).auth.myPermissions()   // Server Component / Route Handler
```

That works because a feature service is a **factory over an `Http`**, not a module of bound
functions:

```ts
export function createUsersApi(http: Http) {
  return { list: (params, signal) => http.get(…), … };
}
```

`api/core/http.ts` is the one request pipeline both sides run. Everything environment-specific is a
`Transport` (`api/core/transport.ts`) — see [02-architecture.md](02-architecture.md) for the full
table of what differs. The upshot: an endpoint, its types, and its querystring encoding are written
**once**, and the browser and the server cannot drift apart.

## The service layer

Two folders. **`src/api/` is the plumbing** — written once, essentially finished:

| File | What's in it | Runs where |
|---|---|---|
| `core/transport.ts` | The `Transport` interface — baseUrl, headers, 401 policy, network-error shape | types only |
| `core/http.ts` | `createHttp(transport)` → `get` / `getById` / `post` / `postById` / `put` / `patch` / `del`. The single pipeline. | both |
| `transports/direct.ts` | `directHttp` → `{NEXT_PUBLIC_API_BASE_URL}/api`. Attaches the access token, rotates once on a 401, then redirects to `/signin`. | browser |
| `transports/app-routes.ts` | `routesHttp` → `/api`, for signin/register/logout. **No** 401 redirect — that means "wrong password". | browser |
| `transports/upstream.ts` | `sessionHttp()`, `anonymousHttp()`, `tokenHttp()`, `SessionExpiredError` | server (`server-only`) |
| `client.ts` | `api` — the browser-wired services | browser |
| `server.ts` | `serverApi()`, `anonymousApi`, `apiLogin`, `apiRefresh` | server (`server-only`) |

**`src/services/` is the endpoints** — one file per feature, plus the shared vocabulary. Everything
here is pure: no `fetch`, no React, no `server-only`, so both sides can import it.

| File | What's in it |
|---|---|
| `<feature>-api.ts` | That feature's request/response types and `create<Feature>Api(http)`. Copy `auth-api.ts`. |
| `app-auth-api.ts` | `appLogin` / `appLogout` — users of `routesHttp`, and where a fresh session's access token is seeded |
| `apipath.ts` | `API_PATH` — every path, no `/api` prefix, `{id}` placeholders |
| `errors.ts` | `ApiError`, `parseApiError`, `ErrorCode`, `getErrorMessage` |
| `types/api-types.ts` | `ApiResponse` / `ApiOkResponse` / `ApiCreatedResponse` / `ApiNoContentResponse` / `PagedResult` |
| `types/auth-types.ts` | Session DTOs: `LoginResponse`, `MyPermissionsResponse`, `UserResponse` |
| `types/common-types.ts` | `ListQueryParams` — the SearchQuery contract every list shares |
| `types/enums.ts` | `MenuType`, `PermissionType` — integers, matching the database keys |
| `utils/list-query-params.ts` | `buildQueryString`, `toListQueryParams` |
| `utils/extract-list-items.ts` | `unwrap`, `extractPage`, `extractListItems` |
| — | Status codes come from `http-status-codes` (`StatusCodes.NO_CONTENT`). No local enum: axios's `HttpStatusCode` isn't available (this app uses fetch) and Node's `http.STATUS_CODES` is server-only. |

**The service layer returns the full envelope** (`ApiResponse<T>`) from every transport, not the bare
payload, so a caller can read `message` or `statusCode` when it matters. Hooks unwrap it with
`select: (r) => r.data`; server callers read `.data`.

The import rule: **server code may import anything from `services/` and from `api/core/`, but only
`api/transports/upstream.ts` among the transports.** `services/` contains no token handling at all —
the transport does that, and which transport is in play is decided in exactly two files. See
[04-auth.md](04-auth.md).

## Fetching on the server

```tsx
import { redirect } from "next/navigation";
import { serverApi, SessionExpiredError } from "@/api/server";

export default async function Page() {
  try {
    const api = await serverApi();
    const res = await api.users.list({ page: 1, pageSize: 10 });
    return <UserTable page={res.data} />;
  } catch (error) {
    if (error instanceof SessionExpiredError) redirect("/signin?next=/users");
    throw error;
  }
}
```

`sessionHttp()` deliberately **refuses** an expired access token rather than refreshing it: Next.js
cannot set cookies during a Server Component render, and the API rotates the refresh token on every
use — so refreshing there would invalidate the old token with no way to persist the new one,
silently signing the user out. The browser path has no such limit, because `/api/auth/token` is a
Route Handler and *can* write the rotated cookie back.

Prefer hooks for anything interactive. A Server Component can render data but can't re-render it:
search, paging, and post-mutation refresh become URL round-trips instead of cache invalidations.

## Query keys

Defined centrally in [src/lib/query/keys.ts](../src/lib/query/keys.ts), hierarchically:

```ts
queryKeys.users.all()        // ["users"]
queryKeys.users.lists()      // ["users", "list"]
queryKeys.users.list(params) // ["users", "list", { page: 1, … }]
queryKeys.users.detail(id)   // ["users", "detail", "abc-123"]
```

The file ships `queryKeys.me` plus a commented template for exactly this shape.

Invalidation matches by **prefix**, which is the whole reason for the hierarchy:

```ts
qc.invalidateQueries({ queryKey: queryKeys.users.lists() });
// → refetches every user list, whatever its page or filters
```

Inline array literals scattered through components are how caches go stale in ways nobody can trace.
Don't.

## Defaults, and the reasoning

From [src/lib/query/client.ts](../src/lib/query/client.ts):

- **`staleTime: 30s`** — admin data changes when someone changes it, not on a timer. Mutations
  invalidate explicitly, so this is just tab-switch smoothing.
- **`retry`: not on 4xx** — retrying a 401/403/404/409 repeats a definitive answer more slowly.
  Only 5xx and 408 retry.
- **`mutations.retry: false`** — a `POST` is not idempotent. An automatic retry could create the
  row twice.
- **`refetchOnWindowFocus: false`** — alt-tabbing shouldn't cause a burst of requests.

## Mutations

```ts
export function useSaveUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveUserInput) => api.users.save(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.users.lists() });
    },
  });
}
```

Every mutation invalidates the keys its write could have touched. For a create, that's *all* lists —
a new row can land on any page depending on the sort, and `totalCount` changed regardless.

Use `mutateAsync` when you need to await it (to close a dialog on success); use `mutate` when
fire-and-forget is fine.

## Errors

Everything throws `ApiError`, whatever shape the API used. See
[src/services/errors.ts](../src/services/errors.ts).

```ts
const { error } = useUsers(params);

if (error instanceof ApiError) {
  error.status        // 403
  error.code          // "USER_005"
  error.message       // localized, from the API
  error.fieldErrors   // { userName: ["'User Name' must not be empty."] }
  error.isForbidden   // true
}
```

The API emits **one** error envelope — `ApiErrorResponse`, with `errors` always an array — for
handler failures, request validation and the auth pre-processor's 401/403 alike. `ErrorResponseContractTests`
in `SkillOS.Tests/Api/` pins that; if it fails, `errors.ts` is what breaks.

> It used to emit three shapes, one of which keyed `errors` by field name. If you're reading older
> frontend code that sniffs the shape of `errors`, that's why — it's no longer needed.

So `parseApiError` doesn't sniff shapes. What it still does is the part no HTTP client covers:
`fetch` doesn't throw on 4xx/5xx, a thrown value must be a real `Error` for `instanceof` and stack
traces, and many failures never produce an API body at all — a gateway's HTML 502, an empty
response, or no response whatever.

Per-field messages come from each error's `propertyName`, and the casing is **not** consistent:
request-validation failures send it camelCase (`userName`), because FastEndpoints applies the JSON
naming policy, while a handler that sets it by hand uses the C# PascalCase name (`UserName`).
Lowercase the first letter before matching it to a form field and both cases work.

Two responses `http.ts` handles for you, so no hook has to:

- **A network failure** becomes `ApiError` with `status: 0` and `isNetwork === true`, rather than a
  raw `TypeError: fetch failed`.
- **A 401** means the proxy could not refresh the session, so it redirects to `/signin?next=…`
  before the error propagates. An aborted request is re-thrown untouched, so TanStack Query sees a
  cancellation as a cancellation.

## Field errors on forms

Map `error.fieldErrors` onto the form with `form.setError`, lowercasing the first letter of each key
for the reason above:

```ts
catch (e) {
  if (e instanceof ApiError && e.fieldErrors) {
    for (const [field, messages] of Object.entries(e.fieldErrors)) {
      const name = field.charAt(0).toLowerCase() + field.slice(1);
      form.setError(name as keyof FormValues, { message: messages[0] });
    }
  }
}
```

That is the *server's* validation. The client's runs first and is configured separately — see
`mode: "onTouched"` in `features/auth/components/signin-form.tsx`, which reports a bad field when it
loses focus instead of holding every message back until submit.

## Pagination

`PagedResult<T>` gives you `totalPages`, `hasNextPage`, `hasPreviousPage` computed server-side —
just use them.

`placeholderData: (previous) => previous` keeps the current rows visible while the next page loads
instead of flashing an empty table. The rows render at 60% opacity while stale (`isPlaceholderData`).

## The querystring has a trap

Every list endpoint inherits `SearchQuery`, whose per-feature filters arrive in a `Filters`
dictionary. ASP.NET binds a dictionary by **bracket encoding**, so a flat key does not work:

```
?Filters[RoleId]=<guid>      ✅
?roleId=<guid>               ❌ silently ignored — you get an unfiltered list, not an error
```

Silently is the operative word: the wrong form is not a 400, it is a full unfiltered list — which
looks like a bug in your own filtering code.

`toListQueryParams` in [src/services/utils/list-query-params.ts](../src/services/utils/list-query-params.ts)
handles this. It maps the camelCase params a feature works with onto the PascalCase keys
`SearchQuery` binds, and bracket-encodes the filter bag; pass a feature's own filters as
`{ Filters: { RoleId: roleId } }`. Never assemble a querystring by hand.

> **Known backend issue (verified 2026-07-26):** the API ignores `Filters[…]` regardless. On
> `GET /api/users`, a bogus `RoleId` returned exactly the same rows as a real one — confirmed by
> calling the API directly, bypassing this app entirely. `GetAllUsersHandler.cs:38` reads the key
> correctly, so `SearchQuery.Filters` is not being bound from the querystring at all. The frontend
> encoding is right; filters have no effect on any endpoint until that binding is fixed. Assume the
> same for a new feature until you have tested it yourself.

Other constraints `SearchQueryValidatorBase` puts on every list endpoint:

- `PageSize` max **100** — larger is a 400.
- `SortDirection` must be exactly `asc` or `desc`. It defaults to `asc` server-side, so omitting it
  is fine; sending an empty string is a 400.
- `SortBy` is validated by nobody. Each handler switches on a fixed set of lowercase names and
  **silently** falls back to its own default sort for anything else, so a typo looks like "sorting
  is broken" rather than erroring. Narrow it to a union of the names that handler actually
  understands, so a typo is a compile error instead.
