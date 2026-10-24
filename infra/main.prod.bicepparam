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

// Verified on the ACS email service (Domain, SPF, DKIM, DKIM2) with a DoNotReply
// sender, so the app sends as DoNotReply@techlearns.com. It was linked by hand
// before it was written down here; naming it keeps a redeploy from unlinking it,
// since linkedDomains replaces rather than adds.
param emailCustomDomain = 'techlearns.com'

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
