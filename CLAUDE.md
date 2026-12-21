# SkillOS Backend

.NET 10 DDD solution. Structure and conventions mirror the EduSeure ERP backend, scoped to
identity: **User, Role, Menu, Module, RolePermission, UserPermission, UserRole** (+ ActivityLog),
plus **Student** and **VerificationCode** for self-service registration.

## Projects

| Project | Purpose |
|---|---|
| `SkillOS.Domain` | Entities, base classes, domain events, enums. No infrastructure deps. |
| `SkillOS.Persistance` | EF Core (Npgsql), DbContext, configurations, repositories. |
| `SkillOS.Services` | Cross-cutting services and the `ErrorCodes` catalogue. |
| `SkillOS.Api` | FastEndpoints host, vertical-slice `Features/`, auth, DI wiring. |
| `SkillOS.Background.Manager` | Resolves an `IExecutor` by job name. |
| `SkillOS.Background.Schedular` | Hangfire scheduling (`ISchedular`). |
| `SkillOS.Background.Executor` | Job executors (currently the domain-event dispatcher). |

Reference direction: `Api → Services → Persistance → Domain`. Never reference backwards.

## Stack

FastEndpoints · MediatR · ErrorOr · FluentValidation · Mapster · EF Core 10 + Npgsql · Serilog · Hangfire · Scrutor + Castle DynamicProxy

## Key conventions

- **No ERP-style tenancy.** There is no tenant query filter, and there will not be one like ERP's
  `Institute` filter — the only global query filter is soft-delete
  (`ApplicationDbContext.SoftDeleteQueryFilter`). Campuses will instead get **their own logins**
  on the shared account system: campus users who perform campus operations (to be defined as the
  product firms up). One account, one password store; campus access is something a user holds,
  not a separate database or a filtered copy of the app.
- **snake_case** columns/tables, applied globally by `UseSnakeCaseNamingConvention()`. Entity
  configs use the fluent API.
- **UTC everywhere.** A value converter forces `DateTimeKind.Utc` on every mapped `DateTime`,
  because Npgsql `timestamptz` rejects non-UTC kinds.
- **Vertical slices** under `Api/Features/{Feature}/` → `Commands/{Op}/` and `Queries/{Op}/` (the
  command or query, `{Op}Handler`, validator), `DTOs/`, `Endpoints/`, `Shared/`. One folder = one
  Swagger tag = one route prefix, set once by its `{Feature}Group`; each endpoint calls
  `Group<{Feature}Group>()` with **one** relative route — no aliases, no `WithTags`. `Auth` is
  sign-in and the session (`/api/auth/*`); `Users` is admin user management only.
- **Handlers return `ErrorOr<T>`**; endpoints convert via `ResponseHandler.ProcessErrorOr*` and
  always wrap in `ApiResponse<T>` / `ApiErrorResponse`.
- **Errors are codes, not strings.** Add to `Services/Errors/ErrorCodes.cs` AND to
  `Api/Resources/ErrorMessages.resx` (+ `.hi.resx`) — the code IS the resource key.
- **No automated tests.** There is no test project, by decision — `SkillOS.Tests` was removed.
  Don't add a test project or write test cases (backend or `skillos-web`), and don't ask for them
  in review. Verify a change by building it and exercising it against the running app.
- **Repositories** are auto-registered by Scrutor (any class in an `Implementations` namespace,
  bound to its `Interfaces` counterpart) and wrapped in a logging proxy.

## Authorization

Every protected endpoint declares `[SkillOSAccess(MenuTypes.X, PermissionType.Y)]`.
`AuthenticationPreprocessor` (a global FastEndpoints pre-processor) enforces it:

1. No `[SkillOSAccess]` → endpoint is anonymous, no checks run.
2. Validates the JWT, loads the user, rejects inactive accounts.
3. Checks `UserPermission` overrides (**an explicit Denied always wins**), then falls back to
   `RolePermission` via the user's roles.

Three endpoints are **anonymous by design**, not by omission — `POST /api/auth/register` and the two
under `/api/auth/verification/*`. See [Registration](#registration) before touching them.

**There is no bypass.** The user has no `IsSuperAdmin`/`IsAccountManager` flag — permission comes
only from a role grant or a user override. Consequences worth knowing:

- A user with no roles can reach nothing protected.
- **A new `MenuTypes` member is unreachable by everyone until some role is granted it.** Add the
  grant in `RolePermissionConfiguration.AdminGrants` (or via the API) when you add a menu.
- The seed in `Configuration/SeedData.cs` + `RoleConfiguration` + `UserRoleConfiguration` +
  `RolePermissionConfiguration` is the *only* way into a fresh database. It wires
  admin user → `Administrator` role → the super admin's menus (Dashboard, Institutes, Students,
  Programmes, Courses, Contests, Submissions, Roles & Permissions, Activity Log — deliberately not Manage Users,
  User/Role Permissions, Settings or Code Studio). Don't break that chain.
- The JWT carries no role claims — authorization is resolved from the database per request, so
  permission changes take effect immediately rather than at token expiry.

`MenuTypes` and `ModuleType` integer values are **primary keys** seeded by `MenuConfiguration` /
`ModuleConfiguration`, and are referenced by permission rows — never renumber an existing member.

## Local setup

```bash
# Secrets live in user secrets, never in a file under the repo.
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Database=SkillOS;Username=postgres;Password=...;Port=5432;SSL Mode=Disable;Timeout=30;" --project SkillOS.Api
dotnet user-secrets set "JwtSettings:SecretKey" "<32+ random chars>" --project SkillOS.Api
dotnet user-secrets set "Hangfire:DashboardToken" "<any opaque string>" --project SkillOS.Api
# Optional — Azure Communication Services. BOTH keys, or neither: AcsEmailSender.IsConfigured wants
# a resource to send through AND a verified address to send from, and one without the other is a
# channel that reports itself ready and then has every send rejected.
#   ConnectionString  Key Vault secret `acs-connection-string` in rg-techlearns-lms-prod01, or:
#     az rest --method post --url "https://management.azure.com/subscriptions/<sub>/resourceGroups/\
#       rg-techlearns-lms-prod01/providers/Microsoft.Communication/communicationServices/\
#       acs-skillos-prod-cin/listKeys?api-version=2023-04-01" --query primaryConnectionString -o tsv
#   FromAddress       must be a sender on a domain verified in that resource — DoNotReply@techlearns.com.
dotnet user-secrets set "Email:ConnectionString" "<ACS connection string>" --project SkillOS.Api
dotnet user-secrets set "Email:FromAddress" "DoNotReply@techlearns.com" --project SkillOS.Api
dotnet user-secrets set "Email:FromName" "SkillOS" --project SkillOS.Api
# Leave both unset and the email channel reports itself disabled: notifications still reach the
# in-app inbox and nothing throws, and in Development the registration code is written to the log,
# so local signup works without a mail provider. Setting them turns that log fallback OFF — a local
# signup then sends a real email through the production ACS resource.
# Optional — Azure Blob Storage for handlers that need durable file storage.
#   ConnectionString  Key Vault secret `storage-connection-string` in rg-techlearns-lms-prod01, or an
#     Azurite connection string for a local emulator: "UseDevelopmentStorage=true".
dotnet user-secrets set "Storage:ConnectionString" "<storage account connection string>" --project SkillOS.Api
dotnet build
dotnet run --project SkillOS.Api      # applies migrations at startup
# Properties/launchSettings.json pins ASPNETCORE_ENVIRONMENT=Development and http://localhost:5000
# (the port skillos-web's API_BASE_URL points at) — no environment variables needed.
```

Seeded admin: `admin@techlearns.com` / `Admin#SkillOS@2026` — **change this before any
non-local deployment.**

Swagger at `/swagger`, health at `/api/health`, Hangfire dashboard at `/hangfire`.

## Migrations

```bash
dotnet ef migrations add <Name> --project SkillOS.Persistance --startup-project SkillOS.Persistance
```

`ApplicationDbContextFactory` lets EF tools build the context without starting the API host.

## Registration

Self-service student signup lives in `Api/Features/Registration/` and is the only anonymous write
surface in the system: `POST /api/auth/verification/send` → `/verify` → `POST /api/auth/register`.
An address proves itself with a six-digit code *before* the account exists, because there is no user
to hang a code off yet — so `VerificationCode` is keyed by the address, and its row id doubles as
the single-use token the register call presents.

Deliberately **not** the admin `POST /api/users` with its attribute removed. That command binds
`RoleIds` from the request body, and `SeedData.AdminRoleId` is a constant in this repository — an
anonymous caller would grant themselves everything. The role here is `SystemRoles.Student`, chosen
in the handler. Registration also does not go through `INotificationHubService`, which starts from a
`UserId` that does not exist yet; `IVerificationCodeSender` still renders the template from the
database and only the delivery step is direct.

`Verification:RequirePhoneVerification` **must stay false** until `SmsChannel` has an operator
client — no SMS provider means no phone code can be delivered, so turning it on makes registration
impossible rather than stricter.

**Read [docs/registration.md](docs/registration.md) before changing any of it** — the enumeration
answers, the per-destination rate limits, the attempt cap, single-use tokens and the
Development-only log transport are all load-bearing and explained there.

## Notifications

One call reaches several channels: `INotificationHubService.SendAsync` takes a template key and a
bag of values, renders each channel from one `NotificationTemplate` row, and fans out in parallel.
Every channel's body is **Liquid** (Fluid) — including SMS and in-app, which is what lets templates
live in a database row rather than in `.cshtml` files a deploy has to ship.

In-app and email are live (email via Azure Communication Services, `Email:*` config); SMS, WhatsApp
and Push are registered with `IsEnabled = false`, so asking for them is a reported *skip* rather
than a failure. Adding a channel is one class in an `Implementations` namespace — Scrutor and
`IEnumerable<INotificationChannel>` do the rest.

**Read [docs/notifications.md](docs/notifications.md) before changing any of it** — most of the
non-obvious decisions (skip vs failure, one log row per channel, preferences only ever removing
channels, history written after delivery) are load-bearing and explained there.

## Storage

`Services/Storage/` contains the reusable Azure Blob Storage boundary: SAS generation, property
lookup, deletion, and public URL construction. It intentionally has no API endpoints, persistence
model, upload policy, or cleanup job. Features decide their own validation and lifecycle in their
handlers; the future Document Vault can build its request/confirm workflow on this service.

## Deployment

> **Not provisioned for SkillOS yet.** Prod deploys into the existing `rg-techlearns-lms-prod01`
> (shared with the TechLearns stack — resource groups can't be renamed), with SkillOS resources
> named `app-skillos-prod-cin`, `psql-skillos-prod-cin`, …. `az deployment sub what-if` against it
> creates only SkillOS resources and leaves every TechLearns one untouched. Review domains and Key
> Vault secrets before the first run.

`azure-pipelines.yml` (Azure DevOps) builds and deploys the API, the `skillos-web` frontend, or
both — a `deploy` parameter chosen at queue time, resolved with `${{ if }}` so a skipped app has no
stage at all rather than a grey one. Stage bodies live in `pipelines/stages/`.

Three Linux App Services in `rg-techlearns-lms-prod01`, all on the single B1 plan
`asp-skillos-prod-cin`, so there is one thing to scale:

| | App Service | Runtime |
|---|---|---|
| API | `app-skillos-prod-cin` | `DOTNETCORE\|10.0` |
| Web | `app-skillos-web-prod-cin` | `NODE\|22-lts`, started with `node server.js` |
| JudgeBox | `app-skillos-judge-prod-cin` | `DOTNETCORE\|10.0`. Only the API's outbound IPs can reach it, and it has its own pipeline, `pipelines/judgebox.yml` |

**JudgeBox has its own pipeline and is never public.** `judgeBoxBaseUrl` in `pipelines/vars/prod.yml`
is the switch that makes the API call it. Set it only after `pipelines/judgebox.yml` has deployed
once, because that pipeline is what checks the Key Vault secrets exist. The access restriction is
built from the API's outbound IPs, so rerun the infra deployment after any plan move that changes
them. See [infra/README.md § JudgeBox](infra/README.md#judgebox).

The plan was F1 until it was upgraded, and B1 lifts the quota that mattered: on free, the two sites
shared the plan's `WPStopRequests` allowance of **15 worker restarts a day**, which app-setting
writes and deploys both consume, and past it a site reports `state: QuotaExceeded` while deploys
fail with `Site Disabled (CODE: 403)` — an error that names no quota. On B1 every entry in the
site's `usages` reads `limit: -1`, so a stuck or failing deploy is a real fault, never rationing.
Check before assuming: `az webapp show -g rg-techlearns-lms-prod01 -n <site> --query state`.

**Never write app settings immediately before deploying the frontend.** Writing them recycles the
worker, and Kudu with it. A deploy started seconds later races that recycle and loses: Kudu logs
`Express Node Deploy: Running rsync...` — its normal path for a Node zip, extract to `/tmp`, tar
`node_modules` aside, rsync the rest into the *live* `/home/site/wwwroot` — and then nothing at all,
because the container running the rsync is gone. The deployment record stays "in progress" forever,
the CLI reports an unexplained `HTTP_502`, and the site serves 503 from a half-copied wwwroot until
someone stops and starts it. It happened twice, both times within ~25s of an app-setting write.
App Service *does* defer a Kudu recycle until an in-progress deployment finishes, but that only
covers a deployment that already started — writing first leaves the recycle pending, which is the
one case the deferral misses.

So `pipelines/stages/frontend.yml` writes app settings and then **sleeps for a 60-second settle
window** before the deploy step runs, on every deploy — the write is unconditional, so every run
pays the recycle and the wait. (It used to compare first and skip both when nothing had changed;
that was traded away for a script that reads like the backend's. If deploys start tripping the
plan's restart quota, or the wait becomes the reason nobody deploys, the comparison is what to put
back.) The deploy is `az webapp deploy --type zip --timeout 600`
rather than `AzureWebApp@1`, because the task restated `linuxFxVersion` and the startup command on
every run — a second config writer, and so a second recycle in exactly the wrong window.

`WEBSITE_RUN_FROM_PACKAGE` is **deliberately unset, and was tried**. The theory was that mounting
the zip would sidestep the rsync entirely; with the setting applied, Kudu ran
`Optimizing build... / Zipping node_modules... / Express Node Deploy: Running rsync` unchanged. The
documented behaviour is written wholly in Windows `D:\home` terms and did not hold for this Linux
Node site. It bought a read-only wwwroot and no protection. Don't re-add it from the docs alone.

**The pipeline is the only writer of app settings.** Non-secret configuration lives in
`pipelines/vars/prod.yml` and is applied with `az webapp config appsettings set` before the code
goes out; the Bicep templates deliberately declare none, because `Microsoft.Web/sites/config`
replaces the whole collection and two writers meant every `az deployment` wiped the pipeline's
values. Secrets stay in Key Vault and are written as `@Microsoft.KeyVault(...)` references — the
pipeline writes the pointer, never the value.

The settings themselves are defined once, in `pipelines/steps/api-app-settings.yml` and
`web-app-settings.yml`. The deploy stages run them before shipping code; `pipelines/app-settings.yml`
runs them alone (queue-time `target`: both / api / web) for a config-only change with no build.
Add a setting to the step file and both paths get it — never inline one into a stage. That pipeline
cannot change `NEXT_PUBLIC_*` values (build inputs), and writing settings restarts the site.

The frontend ships as a Next.js **standalone** build (`output: "standalone"`), assembled on the
agent and deployed as a zip, so the plan never spends its CPU on an install-and-compile. Two
consequences worth remembering: `public/` and `.next/static/` must be copied beside `server.js` by
hand (the pipeline does; miss it and the site serves unstyled HTML rather than failing), and
`NEXT_PUBLIC_*` values are baked in at build time, so changing one on the App Service does nothing.

**The site's browser code calls the API directly, so `Cors:AllowedOrigins` is load-bearing.** The
Next.js app used to proxy every call (`/api/proxy/*`); it now hands the browser a short-lived access
token from `/api/auth/token` and the browser goes straight to the API — one hop instead of two, on a
plan where the second hop was the same worker rendering the page. Two things this makes fragile in a
way nothing in the API's logs will tell you:

- `corsAllowedOrigins` (`pipelines/vars/prod.yml`, written by the **backend** stage) must list every
  hostname the site answers on — today `https://skillos.techlearns.com` and the `azurewebsites.net` one —
  and must contain `siteUrl` spelled exactly. Wrong or missing, and the site loads, signs in, then
  fails every authenticated call with only a browser-console message — **and nobody can register
  either**, because the two `/api/auth/verification/*` calls are browser-direct as well. So **binding
  a custom domain is a backend change too**, and a new site origin needs the backend stage to run
  first or together — a frontend-only deploy cannot introduce one.
- `publicApiBaseUrl` becomes `NEXT_PUBLIC_API_BASE_URL` at build time, and is a separate variable
  from `apiBaseUrl` on purpose: one must resolve from a student's phone, the other only from the App
  Service.

**"Continue with Google" and "Continue with GitHub" are all three or none.**
`googleClientId`/`githubClientId` + `googleRedirectUri`/`githubRedirectUri` (backend stage) and the
`google-client-secret`/`github-client-secret` Key Vault secrets (created only when
`SKILLOS_GOOGLE_CLIENT_SECRET`/`SKILLOS_GITHUB_CLIENT_SECRET` is set on an infra deployment) —
`GoogleAuthSettings.IsConfigured` and `GitHubAuthSettings.IsConfigured` want the set. The backend
stage writes all three unconditionally; empty is a supported state, because an empty client id is
what makes `IsConfigured` false — the button answers `EXT_001`/`EXT_005` and the email + six-digit-code
signup is unaffected. The one bad arrangement is a client id with no vault secret behind it — App
Service passes the unresolved `@Microsoft.KeyVault(...)` string through as a literal value, so the
client reports itself ready and fails at the token exchange. The redirect URIs name the *web app's*
route handlers (`/api/auth/google`, `/api/auth/github`), not endpoints on the API, and are registered
verbatim in the provider consoles, so renaming those routes or adding a hostname means a console change too.
The refresh token still never leaves the server — it stays in the httpOnly cookie, and only the
≤60-minute access token crosses to the browser, held in memory. See
[skillos-web/docs/04-auth.md](skillos-web/docs/04-auth.md) before changing any of it.

**Direct is the default for anything new.** A Next.js route handler earns its hop only by doing what
the browser cannot: writing or spending the httpOnly cookie (signin, register, token, logout, the
Google callback), or holding something the browser must not (the OAuth `state`). Sharing a screen
with a call that qualifies is not a reason — that is what kept the verification calls behind
forwarders until they were moved. The test is written out in
[skillos-web/src/api/core/transport.ts](skillos-web/src/api/core/transport.ts).

Infrastructure itself is still applied by hand — see [infra/README.md](infra/README.md).

## Skills

`/add-entity`, `/add-migration`, `/new-endpoint`, `/new-feature`, `/review-backend` — ported from
ERP and rewritten for this project's names and conventions.
