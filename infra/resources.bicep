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
param appServicePlanSku string
param postgresAdminLogin string
param emailCustomDomain string = ''

@secure()
param postgresAdminPassword string

@secure()
param jwtSecretKey string

@secure()
param hangfireDashboardToken string

@description('Authentication:Google:ClientSecret. Optional — empty creates no Key Vault secret, leaving "Continue with Google" unconfigured rather than half-configured.')
@secure()
param googleClientSecret string = ''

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
  }
}

module postgres 'modules/postgres.bicep' = {
  name: 'postgres'
  params: {
    serverName: 'psql-${suffix}'
    location: location
    tags: tags
    adminLogin: postgresAdminLogin
    adminPassword: postgresAdminPassword
    keyVaultName: keyVault.outputs.name
  }
}

// ACS resources are global; only their data location is pinned (India).
module communication 'modules/communication.bicep' = {
  name: 'communication'
  params: {
    communicationServiceName: 'acs-${suffix}'
    emailServiceName: 'email-${suffix}'
    tags: tags
    keyVaultName: keyVault.outputs.name
    customDomainName: emailCustomDomain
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

// Key Vault Secrets User — lets the API's managed identity resolve the
// @Microsoft.KeyVault(...) app settings the pipeline writes. The vault uses
// RBAC, so this role assignment is the only thing standing between the app and
// a 502. The frontend has no secrets and therefore no grant.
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

output apiUrl string = 'https://${webApp.outputs.defaultHostName}'
output webUrl string = 'https://${frontend.outputs.defaultHostName}'

// The pipeline reads these to build app settings it cannot hard-code: the
// vault it points Key Vault references at, and the sender domain ACS resolved.
output keyVaultName string = keyVault.outputs.name
output appInsightsConnectionString string = monitoring.outputs.appInsightsConnectionString
output mailFromSenderDomain string = communication.outputs.mailFromSenderDomain

// Printed so the value the email template hard-codes can be checked against the
// deployment rather than trusted — a wrong one is a broken image in every
// verification mail, and nothing fails loudly when it happens.
output brandAssetsUrl string = storage.outputs.brandBaseUrl
