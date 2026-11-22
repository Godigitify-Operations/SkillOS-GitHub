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

// Prod shares the existing TechLearns resource group (resource groups cannot be renamed).
// SkillOS resources inside it keep their own names: app-skillos-prod-cin, psql-skillos-prod-cin, …
param resourceGroupName = 'rg-techlearns-prod-cin'

// Its own plan, separate from asp-techlearns-prod-cin. B1 rather than the template's F1 default:
// Always On (Hangfire keeps running), and no 15-restarts-a-day quota for deploys to trip.
param appServicePlanSku = 'B1'

// Empty until techlearns.com is added and verified (Domain, SPF, DKIM, DKIM2) on THIS template's
// email service, email-skillos-prod-cin. Today it is verified on a different email service, and
// linking a domain that doesn't exist on this one fails the deployment. Until then the app sends
// from the Azure-managed *.azurecomm.net address.
param emailCustomDomain = ''

param postgresAdminPassword = readEnvironmentVariable('SKILLOS_POSTGRES_ADMIN_PASSWORD')
param jwtSecretKey = readEnvironmentVariable('SKILLOS_JWT_SECRET_KEY')
param hangfireDashboardToken = readEnvironmentVariable('SKILLOS_HANGFIRE_DASHBOARD_TOKEN')

// The only optional secret, so it has a default the other three do not: a deployment run without it
// creates no google-client-secret and leaves "Continue with Google" unconfigured, which is the state
// a fresh environment wants. Two things to know before setting it:
//   - it does nothing on its own. The pipeline writes the Key Vault reference only when
//     `googleClientId` in pipelines/vars/prod.yml is also set.
//   - a deployment run WITHOUT the variable, after one with it, does not delete the secret — an
//     incremental deployment leaves resources the template no longer declares. Rotating means
//     rerunning with a new value; removing means deleting the secret by hand.
param googleClientSecret = readEnvironmentVariable('SKILLOS_GOOGLE_CLIENT_SECRET', '')
