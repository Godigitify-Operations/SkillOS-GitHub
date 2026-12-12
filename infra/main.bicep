// Entry point. Deploys one whole environment from nothing:
//
//   az deployment sub create --name skillos-prod --location centralindia \
//     --parameters infra/main.prod.bicepparam
//
// Every resource name is derived from (workload, env, region) — see the naming
// convention in infra/README.md. Adding stage/dev later is a new .bicepparam
// file with a different `env`, nothing more.
targetScope = 'subscription'

@description('Deployment environment. Drives every resource name. prod is the only environment that exists today; stage and dev come later by passing a different value.')
@allowed([
  'prod'
  'stage'
  'dev'
])
param env string = 'prod'

@description('Azure region. The app is hosted in India.')
@allowed([
  'centralindia'
  'southindia'
  'westindia'
])
param location string = 'centralindia'

@description('Workload name used in every resource name.')
param workload string = 'skillos'

@description('An EXISTING resource group to deploy into, e.g. rg-techlearns-prod-cin. Empty creates rg-<workload>-<env>-<region> instead. When set, the group is only referenced — its tags and location are left alone, because it may hold other workloads.')
param resourceGroupName string = ''

@description('App Service plan SKU. One plan runs the API, the Next.js frontend and JudgeBox, so this scales all three. F1 is free (no Always On — cold starts, Hangfire only runs while the site is warm; 60 CPU-min/day and 15 worker restarts/day shared between the two sites). Move to B1 when real traffic arrives, or when deploys start tripping the quota.')
param appServicePlanSku string = 'F1'

@description('PostgreSQL admin login. The API connects (and runs EF migrations at startup) as this user.')
param postgresAdminLogin string = 'skillos_admin'

@description('A customer-managed email domain already verified on the ACS email service, e.g. techlearns.com. It must exist and be verified (Domain, SPF, DKIM) before deploying — this template links it, it cannot create the DNS records. Empty sends from the Azure-managed azurecomm.net domain instead.')
param emailCustomDomain string = ''

@description('Send through an ACS resource that already exists in the target resource group (e.g. acs-techlearns-lms-prod) instead of creating acs-<suffix>. Set all three existing* values, or none. emailCustomDomain is ignored when this is set.')
param existingCommunicationServiceName string = ''

@description('The email service owning the verified domain, e.g. email-techlearns-lms-prod.')
param existingEmailServiceName string = ''

@description('The verified domain already linked to that ACS resource, e.g. techlearns.in.')
param existingEmailDomain string = ''

@description('Postgres availability zone ("1", "2", "3"), or empty to let Azure choose. Pin one when a deploy fails with SkuNotAvailable.')
param postgresAvailabilityZone string = ''

@description('Region for the Postgres server only, when it cannot live beside the apps (e.g. southindia while Central India refuses new Burstable servers). Empty puts it in `location`. The server name follows its own region code: psql-skillos-prod-sin.')
@allowed([
  ''
  'centralindia'
  'southindia'
  'westindia'
])
param postgresLocation string = ''

@secure()
@minLength(16)
@description('PostgreSQL admin password. Stored only in Key Vault.')
param postgresAdminPassword string

@secure()
@minLength(32)
@description('JwtSettings:SecretKey. 32+ chars; changing it invalidates every issued token.')
param jwtSecretKey string

@secure()
@minLength(16)
@description('Hangfire:DashboardToken — guards the /hangfire dashboard.')
param hangfireDashboardToken string

@secure()
@description('Authentication:Google:ClientSecret, the GOCSPX-… half of the OAuth client. Optional and empty by default — no secret is created, and "Continue with Google" stays unconfigured (EXT_001) rather than half-configured. Set it together with googleClientId in pipelines/vars/prod.yml; neither alone does anything.')
param googleClientSecret string = ''

@secure()
@description('RapidApi:Judge0:ApiKey for SkillOS.JudgeBox. Optional and empty by default — no secret is created. Set together with judgeBoxInternalApiKey; the JudgeBox pipeline refuses to deploy until both secrets exist.')
param judgeBoxRapidApiKey string = ''

@secure()
@description('Shared X-JudgeBox-Key between the API and JudgeBox (32+ random chars). Optional and empty by default — no secret is created. Rotating it means rerunning this deployment AND restarting both sites.')
param judgeBoxInternalApiKey string = ''

@description('Allowed origins for direct browser-to-Blob SAS requests (e.g. lecture media and assignment uploads). Pass per environment in main.<env>.bicepparam; keep in sync with corsAllowedOrigins in pipelines/vars/<env>.yml.')
param storageCorsAllowedOrigins array = []

@secure()
@description('Authentication:GitHub:ClientSecret. Optional and empty by default — no secret is created, and "Continue with GitHub" stays unconfigured (EXT_005) rather than half-configured. Set it together with githubClientId in pipelines/vars/prod.yml; neither alone does anything.')
param githubClientSecret string = ''

// Short region codes for resource names. Extend when a new region is allowed above.
var regionCodes = {
  centralindia: 'cin'
  southindia: 'sin'
  westindia: 'win'
}

// The shared name suffix: <workload>-<env>-<regioncode>
var suffix = '${workload}-${env}-${regionCodes[location]}'

// The frontend is its own workload — `skillos-web`, the name of the repo
// folder it deploys — so it lands on app-skillos-web-prod-cin and cannot be
// mistaken for the API at a glance in the portal or in a pipeline variable.
var dbLocation = empty(postgresLocation) ? location : postgresLocation
var postgresServerName = 'psql-${workload}-${env}-${regionCodes[dbLocation]}'

var webWorkload = '${workload}-web'
var webSuffix = '${webWorkload}-${env}-${regionCodes[location]}'

var tags = {
  workload: workload
  environment: env
  managedBy: 'bicep'
}

var webTags = union(tags, {
  workload: webWorkload
})

// JudgeBox is its own workload too — `skillos-judge` — so it reads app-skillos-judge-prod-cin.
var judgeWorkload = '${workload}-judge'
var judgeSuffix = '${judgeWorkload}-${env}-${regionCodes[location]}'

var judgeTags = union(tags, {
  workload: judgeWorkload
})

var createResourceGroup = empty(resourceGroupName)
var rgName = createResourceGroup ? 'rg-${suffix}' : resourceGroupName

resource rg 'Microsoft.Resources/resourceGroups@2024-03-01' = if (createResourceGroup) {
  name: rgName
  location: location
  tags: tags
}

module resources 'resources.bicep' = {
  scope: resourceGroup(rgName)
  dependsOn: [rg]
  name: 'resources-${env}'
  params: {
    location: location
    suffix: suffix
    webSuffix: webSuffix
    tags: tags
    webTags: webTags
    judgeSuffix: judgeSuffix
    judgeTags: judgeTags
    appServicePlanSku: appServicePlanSku
    postgresAdminLogin: postgresAdminLogin
    postgresAdminPassword: postgresAdminPassword
    jwtSecretKey: jwtSecretKey
    hangfireDashboardToken: hangfireDashboardToken
    googleClientSecret: googleClientSecret
    githubClientSecret: githubClientSecret
    judgeBoxRapidApiKey: judgeBoxRapidApiKey
    judgeBoxInternalApiKey: judgeBoxInternalApiKey
    emailCustomDomain: emailCustomDomain
    existingCommunicationServiceName: existingCommunicationServiceName
    existingEmailServiceName: existingEmailServiceName
    existingEmailDomain: existingEmailDomain
    postgresAvailabilityZone: postgresAvailabilityZone
    postgresLocation: dbLocation
    postgresServerName: postgresServerName
    storageCorsAllowedOrigins: storageCorsAllowedOrigins
  }
}

output apiUrl string = resources.outputs.apiUrl
output webUrl string = resources.outputs.webUrl
output judgeBoxUrl string = resources.outputs.judgeBoxUrl
output resourceGroupName string = rgName

// Consumed by the deployment pipeline, which owns every app setting.
output keyVaultName string = resources.outputs.keyVaultName
output appInsightsConnectionString string = resources.outputs.appInsightsConnectionString
output mailFromSenderDomain string = resources.outputs.mailFromSenderDomain
