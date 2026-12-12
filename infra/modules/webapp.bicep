// Linux App Service running the API.
//
// This module deliberately declares NO app settings. Configuration — including
// the `@Microsoft.KeyVault(...)` references that resolve the secrets — is
// written by the deployment pipeline, which is the only writer. What stays here
// is what the pipeline cannot supply: the plan, the runtime, and the identity
// the Key Vault references are resolved with.
//
// The split matters because `Microsoft.Web/sites/config` REPLACES the whole
// settings collection. Two writers meant every `az deployment` silently deleted
// whatever the pipeline had set. Leaving `appSettings` out of `siteConfig`
// entirely is not the same thing: ARM only manages properties a template
// declares, so an incremental deployment now leaves the settings untouched.
//
// See infra/README.md § Who owns app settings.

param planName string
param appName string
param location string
param tags object
param sku string

@description('Resource id of the App Insights component the API reports to. Written as the portal\'s `hidden-link: /app-insights-resource-id` tag, which is what links the site\'s Application Insights blade to it. Empty adds no tag.')
param appInsightsResourceId string = ''

// Template-owned tags REPLACE the site's tags on every deployment, so the portal's link tag has to
// be declared here or the next `az deployment` strips it. Telemetry does not depend on it (that is
// APPLICATIONINSIGHTS_CONNECTION_STRING, written by the pipeline); only the portal shortcut does.
var siteTags = empty(appInsightsResourceId) ? tags : union(tags, {
  'hidden-link: /app-insights-resource-id': appInsightsResourceId
})

// F1 (Free) rejects Always On and doesn't honour health-check instance
// replacement, so both are switched off there; every paid tier gets them.
var isFreeTier = sku == 'F1'

resource plan 'Microsoft.Web/serverfarms@2024-04-01' = {
  name: planName
  location: location
  tags: tags
  kind: 'linux'
  sku: {
    name: sku
  }
  properties: {
    reserved: true
  }
}

resource site 'Microsoft.Web/sites@2024-04-01' = {
  name: appName
  location: location
  tags: siteTags
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: plan.id
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'DOTNETCORE|10.0'
      alwaysOn: !isFreeTier
      http20Enabled: true
      minTlsVersion: '1.2'
      ftpsState: 'Disabled'
      healthCheckPath: isFreeTier ? null : '/api/health'
    }
  }
}

output principalId string = site.identity.principalId
output defaultHostName string = site.properties.defaultHostName

// The frontend and JudgeBox run on this same plan — see modules/frontend.bicep, modules/judgebox.bicep.
output planId string = plan.id

// JudgeBox admits only these addresses (modules/judgebox.bicep).
output possibleOutboundIpAddresses string = site.properties.possibleOutboundIpAddresses
