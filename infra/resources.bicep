// Everything inside the environment's resource group. Wires the modules
// together: secrets land in Key Vault, the API reads them via Key Vault
// references, and its managed identity is granted read access here.
//
// Neither App Service gets app settings from this template — the pipeline
// writes them. See infra/README.md § Who owns app settings.

param location string
param suffix string

@description('Name suffix for the frontend, which carries its own workload name (skillos-web) so its resources never collide with the API\'s.')
param webSuffix string
param tags object
param webTags object

@description('Name suffix for JudgeBox, its own workload (skillos-judge): app-skillos-judge-prod-cin.')
param judgeSuffix string
param judgeTags object
param appServicePlanSku string
param postgresAdminLogin string
param emailCustomDomain string = ''

@description('An ACS resource already in this resource group to send through, e.g. acs-techlearns-lms-prod. Empty creates acs-<suffix> and email-<suffix> instead.')
param existingCommunicationServiceName string = ''

@description('The email service that owns the verified domain, e.g. email-techlearns-lms-prod. Used only with existingCommunicationServiceName.')
param existingEmailServiceName string = ''

@description('The verified domain on that email service, e.g. techlearns.in. It must already be linked to the ACS resource.')
param existingEmailDomain string = ''

var useExistingCommunication = !empty(existingCommunicationServiceName)

@description('Postgres availability zone ("1", "2", "3") or empty for Azure\'s choice.')
param postgresAvailabilityZone string = ''

@description('Postgres region; may differ from `location`.')
param postgresLocation string = location

@description('Postgres server name, carrying its own region code.')
param postgresServerName string = 'psql-${suffix}'

@secure()
param postgresAdminPassword string

@secure()
param jwtSecretKey string

@secure()
param hangfireDashboardToken string

@description('Authentication:Google:ClientSecret. Optional — empty creates no Key Vault secret, leaving "Continue with Google" unconfigured rather than half-configured.')
@secure()
param googleClientSecret string = ''

@description('Authentication:GitHub:ClientSecret. Optional — empty creates no Key Vault secret, leaving "Continue with GitHub" unconfigured rather than half-configured.')
@secure()
param githubClientSecret string = ''

@description('RapidAPI Judge0 key for JudgeBox. Optional — empty creates no Key Vault secret.')
@secure()
param judgeBoxRapidApiKey string = ''

@description('Shared X-JudgeBox-Key between the API and JudgeBox. Optional — empty creates no Key Vault secret.')
@secure()
param judgeBoxInternalApiKey string = ''

@description('Allowed origins for direct browser-to-Blob SAS requests. Keep in sync with corsAllowedOrigins in pipelines/vars/<env>.yml.')
param storageCorsAllowedOrigins array = []

module monitoring 'modules/monitoring.bicep' = {
  name: 'monitoring'
  params: {
    logAnalyticsName: 'log-${suffix}'
    appInsightsName: 'appi-${suffix}'
    location: location
    tags: tags
  }
}

module keyVault 'modules/keyvault.bicep' = {
  name: 'keyvault'
  params: {
    name: 'kv-${suffix}'
    location: location
    tags: tags
    jwtSecretKey: jwtSecretKey
    hangfireDashboardToken: hangfireDashboardToken
    googleClientSecret: googleClientSecret
    githubClientSecret: githubClientSecret
    judgeBoxRapidApiKey: judgeBoxRapidApiKey
    judgeBoxInternalApiKey: judgeBoxInternalApiKey
  }
}

module postgres 'modules/postgres.bicep' = {
  name: 'postgres'
  params: {
    serverName: postgresServerName
    location: postgresLocation
    tags: tags
    adminLogin: postgresAdminLogin
    adminPassword: postgresAdminPassword
    keyVaultName: keyVault.outputs.name
    availabilityZone: postgresAvailabilityZone
  }
}

// ACS resources are global; only their data location is pinned (India). Either SkillOS's own
// (created here) or an existing one in the resource group (referenced, never modified).
module communication 'modules/communication.bicep' = if (!useExistingCommunication) {
  name: 'communication'
  params: {
    communicationServiceName: 'acs-${suffix}'
    emailServiceName: 'email-${suffix}'
    tags: tags
    keyVaultName: keyVault.outputs.name
    customDomainName: emailCustomDomain
  }
}

module communicationExisting 'modules/communication-existing.bicep' = if (useExistingCommunication) {
  name: 'communication-existing'
  params: {
    communicationServiceName: existingCommunicationServiceName
    emailServiceName: existingEmailServiceName
    domainName: existingEmailDomain
    keyVaultName: keyVault.outputs.name
  }
}

// Public brand assets for email. The storage account name has no hyphens —
// Azure allows only lowercase letters and digits, 3-24 characters.
module storage 'modules/storage.bicep' = {
  name: 'storage'
  params: {
    storageAccountName: replace('st${suffix}', '-', '')
    location: location
    tags: tags
    keyVaultName: keyVault.outputs.name
    allowedCorsOrigins: storageCorsAllowedOrigins
  }
}

module webApp 'modules/webapp.bicep' = {
  name: 'webapp'
  params: {
    planName: 'asp-${suffix}'
    appName: 'app-${suffix}'
    location: location
    tags: tags
    sku: appServicePlanSku
    // Built from the name rather than monitoring's resource id, to match the tag the portal wrote
    // character for character — it spells the provider `microsoft.insights`, and a tag value that
    // differs only in case still shows up as a change in every what-if.
    appInsightsResourceId: '${resourceGroup().id}/providers/microsoft.insights/components/appi-${suffix}'
  }
}

// The Next.js frontend. Named for the repo folder it deploys — skillos-web —
// so it reads app-skillos-web-prod-cin, distinct from the API's
// app-skillos-prod-cin. It has no plan of its own: both sites run on
// asp-${suffix}, so there is one thing to scale.
module frontend 'modules/frontend.bicep' = {
  name: 'frontend'
  params: {
    planId: webApp.outputs.planId
    appName: 'app-${webSuffix}'
    location: location
    tags: webTags
    sku: appServicePlanSku
  }
}

// SkillOS.JudgeBox, the code-execution proxy. Third site on the same plan; reachable only from
// the API's outbound IPs (see modules/judgebox.bicep). Created even before its secrets exist —
// an empty site on a plan already paid for costs nothing, and the JudgeBox pipeline refuses to
// deploy code until both Key Vault secrets are there.
module judgeBox 'modules/judgebox.bicep' = {
  name: 'judgebox'
  params: {
    planId: webApp.outputs.planId
    appName: 'app-${judgeSuffix}'
    location: location
    tags: judgeTags
    sku: appServicePlanSku
    allowedCallerIps: webApp.outputs.possibleOutboundIpAddresses
  }
}

// Key Vault Secrets User — lets the API's managed identity resolve the
// @Microsoft.KeyVault(...) app settings the pipeline writes. The vault uses
// RBAC, so this role assignment is the only thing standing between the app and
// a 502. The frontend has no secrets and therefore no grant; JudgeBox has two and gets one below.
resource vault 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: 'kv-${suffix}'
}

var keyVaultSecretsUserRoleId = subscriptionResourceId(
  'Microsoft.Authorization/roleDefinitions',
  '4633458b-17de-408a-b874-0445c86b69e6'
)

resource webAppSecretsAccess 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(vault.id, 'app-${suffix}', keyVaultSecretsUserRoleId)
  scope: vault
  properties: {
    principalId: webApp.outputs.principalId
    roleDefinitionId: keyVaultSecretsUserRoleId
    principalType: 'ServicePrincipal'
  }
}

// Same role for JudgeBox, which resolves judgebox-rapidapi-key and judgebox-internal-api-key.
// Scoped to the whole vault like the API's — RBAC on individual secrets is possible but would be
// the only such grant here, and a reader of this file would assume the vault-wide pattern.
resource judgeBoxSecretsAccess 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(vault.id, 'app-${judgeSuffix}', keyVaultSecretsUserRoleId)
  scope: vault
  properties: {
    principalId: judgeBox.outputs.principalId
    roleDefinitionId: keyVaultSecretsUserRoleId
    principalType: 'ServicePrincipal'
  }
}

output apiUrl string = 'https://${webApp.outputs.defaultHostName}'
output judgeBoxUrl string = 'https://${judgeBox.outputs.defaultHostName}'
output webUrl string = 'https://${frontend.outputs.defaultHostName}'

// The pipeline reads these to build app settings it cannot hard-code: the
// vault it points Key Vault references at, and the sender domain ACS resolved.
output keyVaultName string = keyVault.outputs.name
output appInsightsConnectionString string = monitoring.outputs.appInsightsConnectionString
output mailFromSenderDomain string = useExistingCommunication
  ? communicationExisting!.outputs.mailFromSenderDomain
  : communication!.outputs.mailFromSenderDomain

// Printed so the value the email template hard-codes can be checked against the
// deployment rather than trusted — a wrong one is a broken image in every
// verification mail, and nothing fails loudly when it happens.
output brandAssetsUrl string = storage.outputs.brandBaseUrl
