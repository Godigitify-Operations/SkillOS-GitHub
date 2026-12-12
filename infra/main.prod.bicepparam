// Production parameters. stage/dev get their own main.<env>.bicepparam when
// they exist — same template, different `env`.
//
// Secrets come from environment variables (never commit values here):
//   SKILLOS_POSTGRES_ADMIN_PASSWORD
//   SKILLOS_JWT_SECRET_KEY
//   SKILLOS_HANGFIRE_DASHBOARD_TOKEN
//   SKILLOS_GOOGLE_CLIENT_SECRET      (optional — see below)
using './main.bicep'

param env = 'prod'
param location = 'centralindia'

// Prod deploys into the existing TechLearns LMS resource group (resource groups cannot be renamed).
// SkillOS resources inside it keep their own names: app-skillos-prod-cin, psql-skillos-prod-cin, …
param resourceGroupName = 'rg-techlearns-lms-prod01'

// Its own plan. B1 rather than the template's F1 default:
// Always On (Hangfire keeps running), and no 15-restarts-a-day quota for deploys to trip.
param appServicePlanSku = 'B1'

// TEMPORARY: Postgres lives in South India (psql-skillos-prod-sin) while the apps stay in Central
// India. Central India refused new Standard_B1ms servers for this subscription in every zone
// (SkuNotAvailable, 2026-11-22/23). Expect ~20-30 ms extra per database round trip. Move it back by
// setting postgresLocation to '' (and postgresAvailabilityZone to '3') once a region-access request
// is approved — that creates psql-skillos-prod-cin; the data has to be dumped and restored across.
param postgresLocation = 'southindia'
// South India has no availability zones for B1ms, so no zone can be pinned there.
param postgresAvailabilityZone = ''

// Email goes through the TechLearns LMS ACS resource already in this group: techlearns.in is
// verified there (Domain, SPF, DKIM, DKIM2) with a DoNotReply sender, so the app sends as
// DoNotReply@techlearns.in. Referenced only — no SkillOS ACS or email service is created, and the
// existing one's linked domains are never touched. emailCustomDomain is unused while these are set.
param existingCommunicationServiceName = 'acs-techlearns-lms-prod'
param existingEmailServiceName = 'email-techlearns-lms-prod'
param existingEmailDomain = 'techlearns.in'
param emailCustomDomain = ''

param postgresAdminPassword = readEnvironmentVariable('SKILLOS_POSTGRES_ADMIN_PASSWORD')
param jwtSecretKey = readEnvironmentVariable('SKILLOS_JWT_SECRET_KEY')
param hangfireDashboardToken = readEnvironmentVariable('SKILLOS_HANGFIRE_DASHBOARD_TOKEN')

// Optional secrets, so they have defaults the other three do not: a deployment run without them
// creates no google-client-secret / github-client-secret and leaves social sign-in unconfigured,
// which is the state a fresh environment wants. Two things to know before setting them:
//   - they do nothing on their own. The pipeline writes the Key Vault reference only when
//     `googleClientId` / `githubClientId` in pipelines/vars/prod.yml is also set.
//   - a deployment run WITHOUT the variable, after one with it, does not delete the secret — an
//     incremental deployment leaves resources the template no longer declares. Rotating means
//     rerunning with a new value; removing means deleting the secret by hand.
param googleClientSecret = readEnvironmentVariable('SKILLOS_GOOGLE_CLIENT_SECRET', '')
param githubClientSecret = readEnvironmentVariable('SKILLOS_GITHUB_CLIENT_SECRET', '')

// Allowed browser origins for direct Blob SAS uploads/playback.
// Keep in sync with `corsAllowedOrigins` in pipelines/vars/prod.yml (no localhost in prod).
// Because infra is applied manually (see infra/README.md), rerun `az deployment sub create`
// whenever a web origin is added or removed.
param storageCorsAllowedOrigins = [
  'https://skillos.techlearns.in'
  'https://skillos.techlearns.com'
  'https://app-skillos-web-prod-cin.azurewebsites.net'
]
