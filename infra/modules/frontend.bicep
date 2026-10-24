// Linux App Service running the skillos-web Next.js frontend.
//
// It shares the API's plan — one plan, two sites, one thing to scale. The Free
// tier's quotas (60 CPU-minutes/day, and a much easier to hit 15 worker-stop
// requests) are charged against the PLAN, so the two apps do spend from the same
// budget and a deploy-heavy day can disable both at once. That is the accepted
// trade: the answer is to scale this one plan, not to run two.
//
// This module deliberately declares NO app settings. Every environment value
// the site needs — API_BASE_URL, SITE_URL, … — is written by the deployment
// pipeline, which is the only writer. See infra/README.md § Who owns app settings.

@description('Resource id of the App Service plan to run on — the API\'s.')
param planId string
param appName string
param location string
param tags object

@description('SKU of the shared plan. Used only to decide Always On, which the Free tier rejects.')
param sku string

// F1 (Free) rejects Always On; every paid tier gets it.
var isFreeTier = sku == 'F1'

resource site 'Microsoft.Web/sites@2024-04-01' = {
  name: appName
  location: location
  tags: tags
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: planId
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'NODE|22-lts'
      // The standalone build has no `next` binary — `next start` would fail. Node runs the
      // generated server directly, which reads PORT from the platform.
      appCommandLine: 'node server.js'
      alwaysOn: !isFreeTier
      http20Enabled: true
      minTlsVersion: '1.2'
      ftpsState: 'Disabled'
    }
  }
}

output principalId string = site.identity.principalId
output defaultHostName string = site.properties.defaultHostName
