# API reference

The .NET API as it **actually behaves**, from reading the source. Swagger is at `/swagger`, OpenAPI
JSON at `/swagger/v1/swagger.json` — but Swagger won't tell you most of what's on this page.

Base URL in dev: `http://localhost:5000` (see [01-getting-started.md](./01-getting-started.md) for
why it's not written down anywhere in the backend).

## Endpoints

`Features/Users/` is the only feature slice that exists. Everything below is it.

| Verb | Route | Access | Returns |
|---|---|---|---|
| POST | `/api/users/login` | anonymous | `ApiResponse<LoginResponse>` |
| POST | `/api/users/refresh-token` | anonymous | `ApiResponse<LoginResponse>` |
| GET | `/api/users/me/permissions` | authenticated | `ApiResponse<MyPermissionsResponse>` |
| GET | `/api/users/profile` | `ManageUsers/View` | `ApiResponse<UserResponse>` |
| GET | `/api/users` | `ManageUsers/View` | `ApiResponse<PagedResult<UserResponse>>` |
| GET | `/api/users/{id}` | `ManageUsers/View` | `ApiResponse<UserResponse>` |
| POST | `/api/users` | `ManageUsers/Add` | 201 `ApiResponse<Guid>` |
| PUT | `/api/users/{id}` | `ManageUsers/Edit` | **204** |
| PATCH | `/api/users/{id}/status` | `ManageUsers/Edit` | **204** |
| POST | `/api/users/{id}/reset-password` | `ManageUsers/Edit` | **204** |
| DELETE | `/api/users/{id}` | `ManageUsers/Delete` | **204** |

Also: `GET /api/health` (anonymous) → `{"status":"healthy"}`.

**Roles, Menus, Modules, RolePermissions, UserPermissions and ActivityLog have no endpoints.** They
exist as domain entities and error codes only.

## Envelopes

Success:

```jsonc
{ "statusCode": 200, "message": "Operation completed successfully",
  "data": { … }, "timestamp": "2026-07-15T11:00:00Z" }
```

`statusCode` is an **integer**, not a string — the enum has no `JsonStringEnumConverter`. There is
no `success` boolean on success responses (only on the preprocessor's 401/403). All casing is
camelCase; the snake_case in the backend is database-only.

Errors come in three shapes — see [05-data-fetching.md](./05-data-fetching.md#errors). `ApiError`
hides the difference.

## Payloads

```jsonc
// POST /api/users/login
{ "userName": "admin@techlearns.com", "password": "…" }
// → { userId, token, refreshToken, tokenExpiresAt, refreshTokenExpiresAt }

// POST /api/users
{ "userName": "…", "email": null, "phone": null,
  "languageCode": null, "roleIds": ["guid"], "password": "…" }
// → 201, data = the new user's Guid, Location: /api/users/{guid}

// PUT /api/users/{id}   — REPLACES roleIds wholesale. Not a patch.
{ "userName": "…", "email": null, "phone": null, "languageCode": null, "roleIds": ["guid"] }

// PATCH /api/users/{id}/status
{ "isActive": true }

// POST /api/users/{id}/reset-password   — invalidates that user's refresh token
{ "newPassword": "…" }
```

```jsonc
// UserResponse
{ "id": "guid", "userName": "…", "email": null, "phone": null,
  "isActive": true, "languageCode": "en",
  "createdAt": "…Z", "updatedAt": null,
  "roles": [ { "roleId": "guid", "name": "Administrator" } ] }

// MyPermissionsResponse
{ "userId": "guid", "userName": "admin@techlearns.com",
  "menus": [ { "menuId": 101, "name": "ManageUsers",
               "moduleId": 1, "moduleName": "Administration",
               "permissions": [1, 2, 3, 4] } ] }
```

## Validation rules

From the `*Validator.cs` files. Mirrored in the frontend's zod schemas for fast feedback.

| Field | Rule |
|---|---|
| `userName` | required, ≤ 256 |
| `password` | required, 8–128 |
| `email` | valid address when non-blank, ≤ 256 |
| `phone` | ≤ 20 |
| `roleIds` | **no validation** — an empty array is accepted |

That last one has teeth: there's no superadmin bypass, so a user with no roles can reach **nothing**
protected. The create form warns about it.

## Enums

Integer values are **database primary keys**. Never renumber.

```
MenuTypes:  ManageUsers=101  ManageRoles=102  ManageRolePermissions=103
            ManageUserPermissions=104  ActivityLogs=105
PermissionType:   View=1  Add=2  Edit=3  Delete=4
PermissionStatus: Granted=1  Denied=2
ModuleType:       Administration=1
```

Seeded `Administrator` grants: ManageUsers and ManageRoles get all four permissions;
ManageRolePermissions and ManageUserPermissions get View/Add/Edit; ActivityLogs gets View only.

## Pagination and filtering

Querystring, bound from `SearchQuery`:

| Param | Default | Notes |
|---|---|---|
| `Page` | 1 | must be > 0 |
| `PageSize` | 10 | **max 100** |
| `Search` | — | matches userName, email, phone |
| `SortBy` | `createdAt` | only `email` \| `username` \| `createdat`; anything else silently falls back |
| `SortDirection` | `asc` | must match `^(asc\|desc)$` |
| `IsActive` | null | null = both |
| `IncludeDeleted` | false | |
| `Filters[RoleId]` | — | the **only** supported filter; flat `?roleId=` is silently ignored |

Response:

```jsonc
{ "totalCount": 42, "items": [ … ], "page": 1, "pageSize": 10,
  "totalPages": 5, "hasNextPage": true, "hasPreviousPage": false }
```

## Error codes

The code **is** the resource key — messages are localized server-side via `ErrorMessages.resx`
against the user's `languageCode`, so `error.message` is already in their language. Don't
re-translate it.

| Code | Meaning |
|---|---|
| `USER_001` | Not found |
| `USER_002` | Email already exists |
| `USER_004` | Unauthorized (401) |
| `USER_005` | Forbidden (403) |
| `USER_006` | Username already exists |
| `USER_009` | Invalid credentials — **same for unknown user and wrong password, deliberately** |
| `USER_010` | Account inactive |
| `USER_011` | Invalid refresh token |
| `USER_012` | Refresh token expired |
| `VAL_*` | Validation |
| `SYS_002` | Internal error |

Status mapping: Validation→400, Unauthorized→401, Forbidden→403, NotFound→404, Timeout→408,
Conflict→409, Failure→500. Client-aborted requests → **499 with an empty body**.

## Tokens

- Access token: **60 minutes**. `ClockSkew.Zero` — expiry is exact to the second.
- Refresh token: **168 hours** (7 days), and **rotated on every use**.
- Claims: `sub`, `unique_name`, `jti`, `nameid`, `name`, and `email` when set.
- **No role or permission claims.** Authorization is resolved from the database per request.

That last point is the one to remember. It's why `/api/users/me/permissions` exists, and why
permission changes apply immediately rather than at token expiry.
