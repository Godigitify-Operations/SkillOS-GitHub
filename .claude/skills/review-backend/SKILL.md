---
name: review-backend
description: Review backend C# code for the SkillOS project. Checks correctness, security, authorization, and convention adherence (FastEndpoints, MediatR, ErrorOr, FluentValidation, Mapster, EF Core/Npgsql, DDD layering, error-code catalogue, seeded permissions, migrations). Use when reviewing a feature, PR diff, or a specific file under SkillOS.*.
argument-hint: [file-or-feature-path]
context: fork
agent: Explore
allowed-tools: Read, Glob, Grep, Bash(git diff:*), Bash(git log:*), Bash(git status:*), Bash(git show:*)
---

# Backend Code Review — SkillOS

You are performing a thorough code review of the **SkillOS** backend (.NET 10, FastEndpoints, MediatR, ErrorOr, FluentValidation, Mapster, EF Core 10 + Npgsql, Hangfire). It is a single-tenant DDD solution; the root `CLAUDE.md` is the authority on conventions. **Read it first**, plus the feature doc for the area under review when one exists:

| Area | Read before reviewing |
|---|---|
| `Features/Registration`, `Features/Users` auth flows | `docs/registration.md` |
| `Features/Notifications`, `Services/Notifications` | `docs/notifications.md` |
| `Features/KnowledgeHub` | `docs/knowledge-hub/` |

Cite the rule you are enforcing when you flag a deviation, so the author can find it.

## Target

Review: **$ARGUMENTS**

If no argument is provided, review everything changed: `git diff HEAD` (or `git diff main...HEAD` on a feature branch) restricted to `SkillOS.*` projects.

Ignore generated/vendored output: `bin/`, `obj/`, `*.Designer.cs`, and `Migrations/ApplicationDbContextModelSnapshot.cs` (but **do** read the migration's `Up`/`Down`, see §8).

---

## Review checklist

For each issue found, output:

> **[SEVERITY]** `File:Line` — Description of the issue and how to fix it.

Severity levels: `CRITICAL` | `WARNING` | `SUGGESTION`

Only report what you verified in the code. **The project has no automated tests, by decision** — never ask for tests or flag missing coverage. A change that *adds* a test project or test files is a finding (`WARNING`): ask for it to be removed.

---

### 1. Layering & vertical slices

- [ ] Reference direction is `Api → Services → Persistance → Domain`. Nothing references backwards (e.g. Domain importing EF/Npgsql, Persistance importing `Api`).
- [ ] Feature lives under `Api/Features/{Feature}/` with `Commands/{Op}/`, `Queries/{Op}/` (command or query, `{Op}Handler`, validator together), `DTOs/`, `Endpoints/`, `Shared/`.
- [ ] The endpoint calls `Group<{Feature}Group>()` and declares **one** relative route — no second route string, no two-verb `Verbs()`, no `WithTags` (the group owns the tag). Route params are camelCase; caller-scoped routes use `me`; no fixed segment beside a parameter (`courses/university` next to `courses/{slug}`).
- [ ] Command/Query implements `IRequest<ErrorOr<T>>`; handler is `IRequestHandler<…, ErrorOr<T>>`.
- [ ] The **handler** is the only place with business rules. Endpoints only run command → mediator → `ResponseHandler`; validators only check shape/presence.
- [ ] Mapster (`*MappingConfig`) maps entity ↔ DTO instead of hand-written property copying. Entities are never returned from an endpoint — DTOs only.
- [ ] Single-tenant: no `Institute`/tenant id, no ERP-style tenant filter. The only global filter is soft-delete.

### 2. Error handling

- [ ] Handlers return `ErrorOr<T>`; domain errors are never thrown as exceptions.
- [ ] Errors are **codes, not strings**: a constant in `Services/Errors/ErrorCodes.cs` **and** an entry in `Api/Resources/ErrorMessages.resx` **and** `ErrorMessages.hi.resx` (the code *is* the resource key). Flag a code missing from either resx, a magic-string code, or an inline English message. Message is produced via `_localizer[ErrorCodes.X.Y, args]`.
- [ ] Error *type* matches the situation (`NotFound` / `Conflict` / `Validation` / `Forbidden` / `Unauthorized`), and the endpoint's `Results<…>` union declares every status the handler can produce (an undeclared type is a runtime failure in `ResponseHandler`).
- [ ] Endpoint converts via the matching `ResponseHandler.ProcessErrorOr*` overload (Created / Ok / NoContent / Accepted…) and always wraps in `ApiResponse<T>` / `ApiErrorResponse`.
- [ ] No silent swallowing (empty `catch`, `catch (Exception)` that returns success). Log with structured templates (`{ProviderId}`), not string interpolation.

### 3. Authentication & authorization (highest-risk area)

Authorization is enforced by the global `AuthenticationPreprocessor`; **no attribute means anonymous with zero checks**.

- [ ] Every protected endpoint declares `[SkillOSAccess(MenuTypes.X, PermissionType.Y)]` with the **right** permission for the verb (Add=POST, Edit=PUT/PATCH, Delete=DELETE, View=GET) and the right menu.
- [ ] `[SkillOSAuthenticated]` is used **only** for identity-scoped endpoints, and those resolve the caller from `UserContext` — **never** from a request id/body field (otherwise any signed-in user can read/write anyone's data).
- [ ] An endpoint with neither attribute (anonymous) is intentional. The only sanctioned anonymous *writes* are `POST /api/auth/register` and `/api/auth/verification/*`. Any new anonymous endpoint is at least `WARNING` — require justification and check what it exposes.
- [ ] Anonymous handlers force `IncludeDeleted = false` **before** `ApplyGlobalFilters` (that flag lifts the soft-delete filter). Anything a caller can bind that widens visibility (`IncludeDeleted`, `isPublished`, arbitrary `Filters` keys) must be checked for data leakage.
- [ ] **No privilege-escalation inputs**: an anonymous or low-privilege command must not bind `RoleIds`, `IsActive`, permission lists, or a `UserId`/`StudentId`. Roles for self-service signup come from `SystemRoles.Student` in the handler, never the body.
- [ ] A new **`MenuTypes`** member has: a `MenuConfiguration` seed row, its `ModuleType`, and a grant appended to `RolePermissionConfiguration.AdminGrants` (otherwise it is unreachable by everyone). Existing integer values of `MenuTypes`/`ModuleType` are **never renumbered or reused** (they are primary keys referenced by permission rows). New grants are *appended* so existing permission row ids stay stable.
- [ ] Seed chain `admin user → Administrator role → every admin menu` (`SeedData`, `RoleConfiguration`, `UserRoleConfiguration`, `RolePermissionConfiguration`) is intact.
- [ ] Handlers take the caller from the injected `UserContext` (`Domain/Common/UserContext`: `UserId`, `UserName`, `IpAddress`), not by parsing claims or reading a body field. No role claims are expected in the JWT.
- [ ] If `GetMyPermissionsHandler` or `AuthenticationPreprocessor.CheckPermissionsAsync` changed, the other changed with it (explicit Denied override always wins).

### 4. Validation

- [ ] Every command/query with input has a validator: `LocalizedValidatorBase<T>` (its helpers attach `ErrorCodes.Validation.*`), and list queries derive from `SearchQueryValidatorBase<TQuery, TResponse>`, which caps `PageSize` at 100 — a list query that bypasses it is unbounded.
- [ ] Required fields `.NotEmpty()`/`.NotNull()`; strings bounded with `.MaximumLength(N)` matching the column length; `.EmailAddress()` on emails; enum properties `.IsInEnum()`; collections have bounds.
- [ ] **Replace semantics**: full *updates replace* — an omitted field is stored as absent. Fields that must not be erased are required, not merely optional. Absent nullable enums are reported as `VAL_001` against their own name rather than binding to `0`.
- [ ] Conditional rules (e.g. marks required only for `StudyInIndia`) are written as `.When(...)` and bounds stay unconditional.
- [ ] Validation messages go through the localizer/error codes, not literals. No business/DB lookups in validators.

### 5. Database & EF Core

- [ ] All DB calls async with `CancellationToken` passed through; no `.Result`/`.Wait()`/`GetAwaiter().GetResult()`.
- [ ] Data access goes through repositories (`Persistance/Interfaces` + `Implementations`, auto-registered by Scrutor and wrapped in the logging proxy). A class outside an `Implementations` namespace silently won't be registered.
- [ ] Read-only queries use `repository.Get()` / `GetListAsync` (both `AsNoTracking`), not the tracked `FindFirstAsync`/`GetByIdAsync` path; no `Include` chains loading whole graphs for a list endpoint; no N+1 inside loops.
- [ ] Mutations persist. `BaseRepository.AddAsync`/`UpdateAsync`/`SoftDeleteAsync` each call `SaveChangesAsync` themselves, so **two repository writes are two separate commits**. A multi-step write that must be atomic (e.g. `Student.Location` + the onboarding row) needs one save of tracked entities or `BeginTransactionAsync`; flag sequential repo calls where a failure between them leaves half-written state.
- [ ] Deletes are **soft** (`SoftDeleteAsync`); a soft delete never fires FK RESTRICT, so the handler must check dependents explicitly (see `DeleteProviderCommandHandler`). Unique indexes that are not filtered by `IsDeleted` mean "restore the row instead of inserting" — check for that.
- [ ] Filtering/sorting/paging on user input uses `SearchQueryExtensions` (`ApplyFilters` / `ApplyGlobalFilters`), not hand-built expression strings. Raw SQL (`FromSqlRaw`, `ExecuteSqlRaw`) is avoided; if present it is parameterized (`FromSqlInterpolated`).
- [ ] EF configurations are `IEntityTypeConfiguration<T>` classes using the fluent API; no snake_case names written by hand (the naming convention does it); required/length/index/unique match the validators.
- [ ] **UTC**: `DateTime` values are UTC (`DateTime.UtcNow`, never `Now`); `Unspecified`/`Local` kinds into Npgsql `timestamptz` fail at runtime. Date filters/bounds parsed from input are forced to UTC.
- [ ] Concurrency-sensitive flows (verification-code attempts, single-use tokens, rate limits) can't be double-spent by two parallel requests.

### 6. Security

- [ ] No string-concatenated SQL/filters; no user input in file paths, redirects, or log format strings.
- [ ] Secrets (connection strings, JWT key, Hangfire token, ACS/Storage connection strings, Google client secret) are **never** committed or logged — user secrets locally, Key Vault references in deployment. Flag any `appsettings*.json` value that looks like a real secret.
- [ ] Passwords/tokens/OTP codes/refresh tokens are never logged or returned in errors. In non-Development, the registration code is not written to the log.
- [ ] **Enumeration safety** on anonymous auth endpoints: identical responses for "exists" vs "doesn't exist" per `docs/registration.md`; per-destination rate limits and attempt caps preserved; tokens single-use.
- [ ] `Verification:RequirePhoneVerification` stays `false` until an SMS operator exists.
- [ ] File uploads: size/content-type/extension validated in the handler, stored via `Services/Storage` (SAS/URL building), never the local disk; stored names are server-generated.
- [ ] CORS / auth config changes: `Cors:AllowedOrigins` still lists every site hostname; JWT validation keeps issuer, audience, signing key, lifetime.
- [ ] Returned DTOs contain no internal fields (password hash, soft-delete flags beyond need, other users' PII).
- [ ] Anonymous or expensive list endpoints inherit the `PageSize <= 100` cap from `SearchQueryValidatorBase`; no unbounded `GetListAsync()` behind an anonymous route.
- [ ] Article/rich-text bodies go through `ArticleBodySanitizer` on create **and** update before storage — the frontend renders them with `dangerouslySetInnerHTML` and relies on it. Any change to its allow-list is security-sensitive.

### 7. Notifications, background jobs & external services

- [ ] Notifications go through `INotificationHubService.SendAsync(templateKey, values)`; no direct email/SMS from handlers (the registration code sender is the documented exception). Templates are Liquid in a `NotificationTemplate` row; a new template key is seeded.
- [ ] Skip vs failure semantics preserved (disabled channel = reported skip, not an exception); a channel failure never fails the business operation.
- [ ] New channel = one class in an `Implementations` namespace; no manual registration.
- [ ] Hangfire jobs: an `IExecutor` in `Background.Executor`, resolved by name through `Background.Manager` and scheduled via `ISchedular`; idempotent and safe to retry; no request-scoped state captured.
- [ ] Domain events are raised on the entity (`AddDomainEvent`) and dispatched by `DomainEventDispatcherExecutor` (enqueued by `SchedularDomainEventEnqueuer`), not published ad hoc from handlers; event types stay deserializable (`IDomainEvent`).

### 8. Migrations & seed data

- [ ] Schema change in the entity/configuration has a matching migration (`dotnet ef migrations add <Name> --project SkillOS.Persistance --startup-project SkillOS.Persistance`) — and the migration is **only** that change (no unrelated drift pulled in by a stale snapshot).
- [ ] `Up` has no accidental `DropTable`/`DropColumn`/rename that loses data; `Down` is coherent. Non-null column added to a populated table has a default/backfill.
- [ ] Hand-edited migrations/snapshot are flagged; migrations are never deleted/renumbered once merged to `main`.
- [ ] Seed rows (menus, modules, roles, role permissions, notification templates, fields of study) use fixed ids and are append-only.
- [ ] Snake_case table/column names come from the convention; indexes/uniques have stable names.

### 9. Code quality & .NET conventions

- [ ] Class name = file name; namespace = folder structure; `async` methods end in `Async` (MediatR `Handle` and FastEndpoints `ExecuteAsync` excepted).
- [ ] `CancellationToken` flows to every awaited call; `IDisposable`/`IAsyncDisposable` wrapped in `using`.
- [ ] No magic numbers/strings — constants, `ErrorCodes`, enums, or options classes bound from configuration.
- [ ] No dead code, commented-out blocks, unused usings/variables/parameters; no `TODO` without a ticket.
- [ ] Comments explain *why* (constraint, trade-off) like the surrounding code; no restating the line below. Existing explanatory comments aren't removed without reason.
- [ ] Docs stay true: if behavior in a documented area changed, the matching `docs/*.md` and the `CLAUDE.md` section are updated in the same change.

---

## Output format

After the checklist, output a summary:

```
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
