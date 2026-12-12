# Infrastructure

Bicep templates for the SkillOS backend on Azure. One template, one environment per
deployment. Today only **prod** exists; stage and dev are added later by creating a new
`main.<env>.bicepparam` with a different `env` value — no template changes.

Everything regional is hosted in India (`centralindia` by default). Azure Communication
Services is a global resource; its data location is pinned to India.

## Naming convention

Every name is `<type>-<workload>-<env>-<region>`, built by `main.bicep` from the `env` and
`location` parameters — never hard-code a resource name.

| Piece | Values |
|---|---|
| `type` | CAF abbreviation: `rg`, `asp`, `app`, `psql`, `kv`, `log`, `appi`, `acs`, `email` |
| `workload` | `skillos` (the API and everything it owns) \| `skillos-web` (the Next.js frontend) \| `skillos-judge` (SkillOS.JudgeBox) |
| `env` | `prod` \| `stage` \| `dev` |
| `region` | `cin` (Central India), `sin` (South India), `win` (West India) |

So prod is `app-skillos-prod-cin`, `psql-skillos-prod-cin`, … The one exception is the resource
group: prod deploys into the existing `rg-techlearns-lms-prod01`, shared with the TechLearns LMS email resources
(set by `resourceGroupName` in `main.prod.bicepparam`; leave it empty to create `rg-<suffix>`). The
template only references that group — its tags are left alone, and an incremental deployment never
touches the TechLearns resources in it.

The frontend, which is its own workload named for the repo folder it deploys, is
`app-skillos-web-prod-cin`. JudgeBox is `app-skillos-judge-prod-cin`. There is no
`asp-skillos-web-*` or `asp-skillos-judge-*` — all three sites run on `asp-skillos-prod-cin`.

## What gets created

| Resource | Notes |
|---|---|
| App Service (Linux, .NET 10) | The API. System-assigned identity, HTTPS only; health check on `/api/health` on paid tiers |
| App Service (Linux, Node 22) | The `skillos-web` frontend, on the same plan; starts with `node server.js` |
| App Service (Linux, .NET 10) | `SkillOS.JudgeBox`, on the same plan; reachable only from the API's outbound IPs — see [JudgeBox](#judgebox) |
| PostgreSQL Flexible Server 16 | `Standard_B1ms`, DB `skillos`; the API runs migrations at startup as the admin user |
| Key Vault (RBAC) | Holds every secret; the app reads them via `@Microsoft.KeyVault(...)` references |
| ACS + Email Service | Azure-managed sender domain, plus `emailCustomDomain` when set; `Email:FromAddress` is derived from whichever wins |
| Log Analytics + App Insights | Wired via `APPLICATIONINSIGHTS_CONNECTION_STRING`, ingestion capped at 0.5 GB/day |

## Cost

Everything is pinned to the cheapest configuration Azure accepts (approx Central India,
pay-as-you-go):

| Resource | Config | ~Monthly |
|---|---|---|
| App Service plan | **F1 Free** (default), running both the API and the frontend | ₹0 |
| PostgreSQL | B1ms + 32 GB, 7-day backups — Azure's absolute floor | ~₹1,500–1,700 |
| Log Analytics / App Insights | Capped at 0.5 GB/day, ~zero at current traffic | ~₹0 |
| Key Vault | Standard, per-10k-operations | ~₹0 |
| ACS Email | Per email (~₹0.02 each) | ~₹0 at signup volume |

Postgres is the only real cost and cannot be made smaller — **but a new Azure free account
gets exactly this shape (750 h B1ms + 32 GB) free for 12 months**, which takes the whole
stack to effectively ₹0 for your first year. Alternatively, `az postgres flexible-server
stop` pauses compute billing for up to 7 days at a time when nobody is using the system.

F1 trade-offs (fine for pre-launch, wrong for production traffic): no Always On, so the app
cold-starts after idle and Hangfire jobs only run while the site is warm; 60 CPU-minutes/day;
no health-check instance replacement. When real users arrive, redeploy with
`appServicePlanSku: 'B1'` (~₹1,100/mo) — a parameter change, nothing else moves, and because
one plan runs both sites it is one change rather than two.

**Free-tier quotas are charged to the plan, not the app, and both sites share them.** The one
that bites first is not CPU: it is `WPStopRequests`, capped at **15 worker restarts a day**.
Every app-setting change and every deploy restarts the worker, so a session spent wiring up a
pipeline can exhaust it without the site ever serving a request. When it trips, the site goes to
`state: QuotaExceeded` and ZIP Deploy fails with a flat `Site Disabled (CODE: 403)` that says
nothing about quotas. Check it with:

```powershell
az webapp show -n app-skillos-prod-cin -g rg-techlearns-lms-prod01 --query "{state:state,usageState:usageState}"
az rest --method get --url "https://management.azure.com/subscriptions/<sub>/resourceGroups/rg-techlearns-lms-prod01/providers/Microsoft.Web/serverfarms/asp-skillos-prod-cin/usages?api-version=2023-12-01" --query "value[?limit!=\`-1\`].{name:name.value,current:currentValue,limit:limit}" -o table
```

It clears on its own at the daily UTC boundary. Scaling the plan to B1 clears it immediately and
removes the cap — which is the real fix if deploys are frequent enough to hit it twice.

## Who owns app settings

**The deployment pipeline, and nothing else.** These templates create the App Services and stop;
neither `modules/webapp.bicep` nor `modules/frontend.bicep` declares a single app setting. Every
value the running apps read — including the `@Microsoft.KeyVault(...)` references — is written by
`azure-pipelines.yml` from `pipelines/vars/<env>.yml`. To change configuration, edit that file and
run the pipeline; editing it in the portal works until the next deploy overwrites it.

The split is not stylistic. `Microsoft.Web/sites/config` **replaces** the whole settings
collection, so while both wrote settings, every `az deployment sub create` silently deleted
whatever the pipeline had set, and the app kept running on the old values until its next restart
made it obvious. Leaving `appSettings` out of the template entirely is different from declaring it
empty: an incremental ARM deployment only manages properties a template mentions, so the settings
survive a redeploy untouched.

Settings follow the `Section__Key` convention (`JwtSettings__SecretKey`,
`ConnectionStrings__DefaultConnection`, …). Secrets are stored only in Key Vault and reach the API
as references resolved at startup by the site's managed identity — so a secret value is never in
this repo, never in App Service configuration, and never on a build agent.

## The email sender domain

`emailCustomDomain` in `main.<env>.bicepparam` names a domain that is **already verified** on the
ACS email service; prod is `techlearns.com`, so the app sends as `DoNotReply@techlearns.com`.
Leave it empty and everything falls back to the Azure-managed `*.azurecomm.net` address.

Two things about it are worth knowing before touching this:

- **The template links the domain; it cannot create it.** Adding a custom domain means creating the
  domain resource and putting the TXT/CNAME records (Domain, SPF, DKIM, DKIM2) in DNS, then naming
  it here. Deploying with a name that isn't verified links a domain ACS will refuse to send from.
- **`linkedDomains` replaces, it does not append.** A domain linked by hand in the portal and left
  out of this parameter is *unlinked* by the next deployment, and every send from it starts failing
  — which looks like an ACS outage rather than a template that quietly won an argument.

The sender username (`DoNotReply`) lives on the domain resource in Azure and is not templated.
`Email:FromAddress` must match it exactly. It is created by hand on the verified domain.

## Deploy

Secrets are supplied through environment variables (the `.bicepparam` reads them with
`readEnvironmentVariable`). Convention: `SKILLOS_<PURPOSE>` in SCREAMING_SNAKE_CASE.

```powershell
$env:SKILLOS_POSTGRES_ADMIN_PASSWORD = "<16+ chars>"
$env:SKILLOS_JWT_SECRET_KEY          = "<32+ chars — changing it logs everyone out>"
$env:SKILLOS_HANGFIRE_DASHBOARD_TOKEN = "<opaque string>"
# Optional secrets with defaults. Empty creates no Key Vault secret, which leaves
# the respective social sign-in unconfigured (EXT_001 / EXT_005) rather than half-configured — see below.
$env:SKILLOS_GOOGLE_CLIENT_SECRET    = "GOCSPX-…"
$env:SKILLOS_GITHUB_CLIENT_SECRET    = "<github-oauth-client-secret>"
# Optional, both or neither — see § JudgeBox.
$env:SKILLOS_JUDGEBOX_RAPIDAPI_KEY     = "<RapidAPI Judge0 key>"
$env:SKILLOS_JUDGEBOX_INTERNAL_API_KEY = "<32+ random chars>"

az deployment sub create `
  --name skillos-prod `
  --location centralindia `
  --parameters infra/main.prod.bicepparam
```

The deployment is idempotent — rerun it to reconcile drift or apply template changes. It creates
empty App Services: neither site has any configuration, or any code, until the pipeline runs.

Then run **`azure-pipelines.yml`** to build, configure and deploy both apps. It is the only thing
that writes app settings, so a fresh environment is not usable until it has run once.

## After the first deployment

1. **Change the seeded admin password** (`admin@techlearns.com`) — the seed value is in the
   repo and must not survive on prod.
2. The first request can 500 briefly while the Key Vault role assignment propagates to the
   app's managed identity; restart the app if it persists.
3. `corsAllowedOrigins` in `pipelines/vars/prod.yml` must list every origin the site answers on, and
   does — `https://skillos.techlearns.com` and the `azurewebsites.net` hostname, both bound to the web app.
   skillos-web's browser code calls the API directly, so a missing or mistyped value here breaks
   every authenticated screen on the site while leaving the API's own logs clean. It must contain
   `siteUrl` spelled exactly — scheme and host, no trailing slash — and binding a further hostname
   (a second domain) means adding it here in the same change. **`www.techlearns.com` is the one
   exception**: `next.config.ts` redirects that host to the apex with a 308 before any page renders,
   so the app is never served on it and it needs no origin here. Bind it as a custom domain with a
   managed certificate on `app-skillos-web-prod-cin` — until it is bound, App Service answers the
   hostname itself and the redirect never runs.
4. **"Continue with Google" is off until three things line up**, and the button answers `EXT_001`
   until they do — which is a working state, not a broken one; email + six-digit-code signup does
   not depend on it. All three, or none (`GoogleAuthSettings.IsConfigured`):
   - `SKILLOS_GOOGLE_CLIENT_SECRET` set on a deployment, so `google-client-secret` exists in the
     vault. **Do this first** — with `googleClientId` set and the secret missing, App Service hands
     the app the unresolved `@Microsoft.KeyVault(...)` string as a literal value, so the client looks
     configured and every exchange fails at Google with `invalid_client`. The pipeline does not check
     — it writes the reference either way.
   - `googleClientId` in `pipelines/vars/prod.yml`, or overridden as a pipeline variable. The
     backend stage writes the three `Authentication__Google__*` settings unconditionally; an empty
     client id is what keeps `IsConfigured` false, and makes the unresolved secret reference inert.
   - `googleRedirectUri` registered **verbatim** in the Google Cloud console under the OAuth client's
     Authorized redirect URIs. It points at the web app (`https://skillos.techlearns.com/api/auth/google`),
     not at the API, and Google does no prefix matching — production and `http://localhost:3000` are
     two separate entries there.
5. **"Continue with GitHub" follows the identical "all three or none" rule**, answering `EXT_005` until configured:
   - `SKILLOS_GITHUB_CLIENT_SECRET` set on a deployment, so `github-client-secret` exists in Key Vault.
   - `githubClientId` in `pipelines/vars/prod.yml` (kept empty until the vault secret exists).
   - `githubRedirectUri` registered **verbatim** in GitHub Developer Settings under Authorization callback URL (`https://skillos.techlearns.in/api/auth/github`).
6. **The Google Maps key is not in Key Vault, on purpose.** `NEXT_PUBLIC_` values are inlined into
   the JS bundle by `next build`, so the value has to be a real string on the build agent — a
   `@Microsoft.KeyVault(...)` reference has no App Service to resolve it there, and an app setting
   of that name resolves at runtime and is never read. It comes from the `vg-skillos-prod`
   variable group (Pipelines → Library) as `googleMapsApiKey`.

   That keeps the property that a build agent never reads a secret value, and costs nothing: the key
   ships to every browser regardless, and is protected by HTTP-referrer and API restrictions on the
   key in Google Cloud Console rather than by secrecy. Empty or undefined is supported — Current
   Location becomes a plain text box. Changing it means a new frontend build, not a restart.

## JudgeBox

`SkillOS.JudgeBox` is the code-execution proxy in front of Judge0 on RapidAPI. It runs no untrusted
code itself, so it needs no sandbox or privileged container and can live on an ordinary App Service:
`app-skillos-judge-prod-cin`, the third site on `asp-skillos-prod-cin`. It is a thin proxy that
spends each request waiting on Judge0, so it adds little load to the B1 plan. Its own rate limiter
caps contest bursts.

**Only the API can reach it.** `modules/judgebox.bicep` sets access restrictions that allow just the
API site's `possibleOutboundIpAddresses` and deny everything else, so every other caller, including
build agents and the browser, gets App Service's 403. On top of that, JudgeBox checks the
`X-JudgeBox-Key` shared secret on every `/api/judge/*` call. Both layers are needed: outbound IPs on
multi-tenant App Service are shared with other customers, and the key alone would leave `/health`
public. Together they stand in for a VNet until one exists (see below). The Kudu (SCM) site keeps
its own open rules so the pipeline can still deploy.

> **Rerun the infra deployment after any plan move that changes the API's outbound IPs**, such as a
> tier-family change (B1 → P1v3). Until you do, the API's new addresses get 403 from JudgeBox and
> Code Studio / contest judging fail with a JudgeBox error.

Two Key Vault secrets, created only when their `SKILLOS_*` variable is set (both or neither):

| Secret | Read by |
|---|---|
| `judgebox-rapidapi-key` | JudgeBox, as `RapidApi:Judge0:ApiKey` |
| `judgebox-internal-api-key` | JudgeBox as `RapidApi:Judge0:InternalApiKey` **and** the API as `JudgeBox:InternalApiKey` |

JudgeBox's managed identity gets **Key Vault Secrets User**, the same grant the API has.

Turning it on, in order:

1. Run the infra deployment with `SKILLOS_JUDGEBOX_RAPIDAPI_KEY` and
   `SKILLOS_JUDGEBOX_INTERNAL_API_KEY` set. That creates the site, the restriction, the grant and
   both secrets. (The site is created on every run either way; without the secrets it just stays
   empty.)
2. Run **`pipelines/judgebox.yml`**, registered in Azure DevOps as its own pipeline. It checks that
   both secrets exist through ARM metadata, without reading a value, and stops if either is missing.
   Then it writes the app settings, deploys, and checks that the site is Running **and** answers a
   public caller with 403. A 200 fails the run, because it means the restriction is gone.
3. Set `judgeBoxBaseUrl` in `pipelines/vars/prod.yml` to
   `https://app-skillos-judge-prod-cin.azurewebsites.net` and run the backend stage (or
   `app-settings.yml` with `api`). This is the switch. The API's settings step writes the
   `JudgeBox__InternalApiKey` reference only when that URL is set, so the API never holds a reference
   to a secret that is not there. Contest auto-judging is a second switch,
   `judgeBoxContestAutoJudgingEnabled`.

The pipeline cannot health-check JudgeBox directly, because the agent is outside the restriction.
The end-to-end check is Code Studio "Run" returning a result after step 3.

## Growing up later

Deliberately deferred while the project is small, in rough priority order:

- VNet integration + private Postgres access (today: `Allow Azure services` firewall rule,
  because multi-tenant App Service has no stable outbound IP). The same VNet would let JudgeBox take
  a private endpoint and drop its outbound-IP allow-list.
- A non-admin database role for the app, once migrations move out of app startup.
- Zone redundancy / HA on Postgres, plan scale-out, geo-redundant backups.
- Running `az deployment sub create` from the pipeline too. Today the templates are applied by
  hand and only the apps are deployed automatically, because the deployment needs the three
  `SKILLOS_*` secrets and putting those in a variable group is a decision, not a chore.
- A custom domain and managed certificate on the **API** App Service, replacing the
  `*.azurewebsites.net` hostname that `apiBaseUrl` and `publicApiBaseUrl` still point at. The site
  already has one (`techlearns.com`); the API does not. Note the ordering when either moves: a new
  site origin has to reach `corsAllowedOrigins` (backend stage) before, or with, the frontend build
  that starts using it — the domain was bound to the web app without that, and every authenticated
  screen on it failed CORS until the backend stage caught up.
