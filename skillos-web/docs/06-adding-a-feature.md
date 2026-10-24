# Adding a feature

The recipe, using **Roles** as the worked example.

There is no full CRUD feature in the repo to copy any more — the Users screen was removed. The two
things to read instead are [services/auth-api.ts](../src/services/auth-api.ts) for the service shape
and [lib/auth/use-session.ts](../src/lib/auth/use-session.ts) for the hook shape; between them they
cover every layer below, minus the mutations.

> Roles has no API endpoints yet either. You would add those on the .NET side first — the backend
> has an `/new-feature` skill for exactly that.

## 1. Backend first

The frontend can't do anything the API doesn't expose. You need the endpoints, and a
`RolePermission` grant so somebody can actually reach them.

Remember: **a new `MenuTypes` member is unreachable by everyone until some role is granted it.**
Add the grant in `RolePermissionConfiguration.AdminGrants`.

## 2. Add the paths

In [src/services/apipath.ts](../src/services/apipath.ts). Two rules: **no leading slash and no
`/api` prefix** (the transport supplies the base — `{NEXT_PUBLIC_API_BASE_URL}/api` in the browser,
`{API_BASE_URL}/api`
on the server), and **every id-scoped path
spells out `{id}`**. The second is enforced by the compiler — `putApi`/`patchApi`/`deleteApi`/
`getByIdApi`/`postByIdApi` accept only `PathWithId`, so a path missing the placeholder won't build.

```ts
ROLES: {
  LIST: "roles",
  CREATE: "roles",
  GET_BY_ID: "roles/{id}",
  UPDATE: "roles/{id}",
  DELETE: "roles/{id}",
},
```

## 3. Add the service

`src/services/role-api.ts` — the feature's types and one method per endpoint. This file knows the
HTTP contract and nothing about React. Types are camelCase, mirroring the .NET DTO; enums are
integers. **Kebab-case filenames**, like everything else in `src/`.

It is a **factory taking an `Http`**, not a module of bound functions. That is what lets the same
service run in the browser and on the server — both against the .NET API, differing only in where
the bearer token comes from — you
write the endpoint once and both sides get it. Keep it pure: no `fetch`, no React, no `server-only`.

```ts
export interface RoleResponse {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
}

export interface RolesQueryParams extends ListQueryParams {
  sortBy?: "name" | "createdat";
}

export function createRolesApi(http: Http) {
  return {
    list: (params: RolesQueryParams = {}, signal?: AbortSignal) =>
      http.get<PagedResult<RoleResponse>>(API_PATH.ROLES.LIST, toListQueryParams(params), signal),

    byId: (id: string, signal?: AbortSignal) =>
      http.getById<RoleResponse>(API_PATH.ROLES.GET_BY_ID, id, signal),

    create: (body: CreateRoleRequest) =>
      http.post<string, CreateRoleRequest>(API_PATH.ROLES.CREATE, body),

    update: (id: string, body: UpdateRoleRequest) =>
      http.put<UpdateRoleRequest>(API_PATH.ROLES.UPDATE, id, body),

    remove: (id: string) => http.del(API_PATH.ROLES.DELETE, id),
  };
}

export type RolesApi = ReturnType<typeof createRolesApi>;
```

Shared types (`ApiOkResponse`, `PagedResult`, `ListQueryParams`, `MenuType`) come from
`services/types/`. Feature-specific ones live in the feature service, next to the calls that use them.

## 3b. Wire it into both sides

Two lines, and `roles` is available everywhere:

```ts
// src/api/client.ts — browser
export const api = { auth: …, roles: createRolesApi(directHttp) };

// src/api/server.ts — server
return { auth: …, roles: createRolesApi(http) };
```

## 4. Add query keys

In [src/lib/query/keys.ts](../src/lib/query/keys.ts), same hierarchical shape:

```ts
roles: {
  all: () => ["roles"] as const,
  lists: () => [...queryKeys.roles.all(), "list"] as const,
  list: (params: RolesQueryParams) => [...queryKeys.roles.lists(), params] as const,
  detail: (id: string) => [...queryKeys.roles.all(), "detail", id] as const,
},
```

## 5. Add the hooks

`src/features/roles/hooks/use-roles.ts` — one `useQuery` per read, one `useMutation` per write, each
mutation invalidating what it could have changed. Hooks call the service; they never build URLs.

```ts
"use client";

export function useRoles(params: RolesQueryParams) {
  return useQuery({
    queryKey: queryKeys.roles.list(params),
    queryFn: ({ signal }) => api.roles.list(params, signal),
    // The service returns the envelope; components want the payload.
    select: (response) => response.data,
    placeholderData: (previous) => previous,
  });
}

export function useCreateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateRoleRequest) => createRoleApi(input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.roles.lists() }),
  });
}
```

## 6. Build the screen

`src/features/roles/components/roles-page.tsx`, starting `"use client"`. Gate actions on
permissions:

```tsx
const { can } = useSession();
const canAdd = can(MenuType.ManageRoles, PermissionType.Add);

{canAdd && <Button onClick={() => setCreating(true)}>New role</Button>}
```

## 7. Add the route

`src/app/(portal)/(admin)/admin/roles/page.tsx` — thin, a Server Component:

```tsx
import type { Metadata } from "next";
import { RolesPage } from "@/features/roles/components/roles-page";

// The root layout sets `title.template: "%s | SkillOS"`, so this alone renders as
// "Roles | SkillOS". Do not repeat the brand here — you get it twice.
export const metadata: Metadata = { title: "Roles" };

export default function Page() {
  return <RolesPage />;
}
```

## 8. Turn on the nav item

**There is no nav file to edit.** The sidebar is built from `GET /api/users/me/permissions`: each
menu the user holds arrives with its name, route, icon and section (`lib/auth/navigation.ts` shapes
it). So a screen appears in the nav in two steps, one on each side:

1. **Backend** — the menu exists and a role holds it. Add the `MenuTypes` member, seed it in
   `MenuConfiguration` with its `Route` (e.g. `/admin/roles`), and append the grant to
   `RolePermissionConfiguration` — then add a migration. `ManageRoles` (102, `/admin/roles`) is
   already seeded and granted to Administrator, so for Roles this step is done.
2. **Frontend** — tell the client the page exists. Add the route to
   [components/layout/implemented-routes.ts](../src/components/layout/implemented-routes.ts):

```ts
export const IMPLEMENTED_ROUTES: ReadonlySet<string> = new Set([HOME_PATH, ADMIN_PATH, "/admin/roles"]);
```

Until step 2, the row renders as "coming soon" rather than a link to a 404 — which is why a menu can
be seeded ahead of its screen. The admin console home (`/admin`) picks the new row up as a card too.

For gating controls *inside* the page, use `can(MenuType.ManageRoles, PermissionType.Add)` from
`useSession()`. Drive it from `MenuType`, not from a parallel list of strings: those integers are the
same primary keys the .NET `AuthenticationPreprocessor` authorizes against, so the UI cannot offer
someone an action the API will then 403.

## 9. Check it

```bash
bun run lint
bun run build     # typechecks too
```

Then actually drive it in the browser: create one, edit it, delete it, and reload to confirm the
change stuck. A green build only means it compiles.

## Conventions worth repeating

- **Components never call `api` or a service directly.** Hooks in `features/*/hooks/` only.
- **Hooks never build URLs.** Paths live in `API_PATH`, requests in `services/<feature>-api.ts`.
- **Query keys come from `queryKeys`.** Never inline an array literal.
- **Permission checks hide UI, they don't secure it.** The API decides.
- **Mirror the API's validation rules** in the form's zod schema for fast feedback, but never
  assume they're the only check.
- **Route files stay thin.** Real work lives in `features/`.
- **Push `"use client"` down**, as close to the interactivity as you can.
