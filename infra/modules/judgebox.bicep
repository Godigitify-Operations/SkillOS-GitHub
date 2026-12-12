// Linux App Service running SkillOS.JudgeBox — the code-execution proxy in front of Judge0 on
// RapidAPI. It executes nothing itself (no sandbox, no privileged container), which is why it can
// live on an ordinary App Service at all.
//
// It shares the API's plan, beside the API and the web app — one plan, three sites, one thing to
// scale. JudgeBox is a thin HTTP proxy that spends most of each request waiting on Judge0, so it
// adds little CPU to the plan; contest end-bursts are bounded by its own rate limiter.
//
// NOT PUBLIC. Only the API may call it. Two layers:
//   1. Access restrictions (below): only the API site's possible outbound IPs reach the main site.
//      Everything else gets App Service's own 403, before JudgeBox runs.
//   2. The X-JudgeBox-Key shared secret, checked by JudgeBox on every /api/judge/* call.
// Layer 1 alone is not enough: multi-tenant outbound IPs are shared with other customers on the
// same scale unit. Layer 2 alone is not enough either: /health would be public. Together they
// stand in for the private network the JudgeBox README asks for, without the VNet that
// infra/README.md § Growing up later still defers.
//
// The SCM (Kudu) site does NOT inherit the restriction, so the pipeline's zip deploy from a hosted
// agent still works. Kudu authenticates every request itself, exactly as on the other two sites.
//
// Like the other sites, this module declares NO app settings — the pipeline writes them. See
// infra/README.md § Who owns app settings.

@description('Resource id of the App Service plan to run on — the API\'s.')
param planId string
param appName string
param location string
param tags object

@description('SKU of the shared plan. Used only to decide Always On and health check, which the Free tier rejects.')
param sku string

@description('The API site\'s possibleOutboundIpAddresses (comma-separated). These, and only these, may reach JudgeBox. They change only if the plan moves to another scale unit (e.g. a tier-family change such as B1 → P1v3); rerun the deployment after one.')
param allowedCallerIps string

var isFreeTier = sku == 'F1'

var callerIps = filter(split(allowedCallerIps, ','), ip => !empty(trim(ip)))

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
      linuxFxVersion: 'DOTNETCORE|10.0'
      alwaysOn: !isFreeTier
      http20Enabled: true
      minTlsVersion: '1.2'
      ftpsState: 'Disabled'
      // Platform health pings are internal to the instance and are not subject to the
      // access restrictions below.
      healthCheckPath: isFreeTier ? null : '/health'
      ipSecurityRestrictionsDefaultAction: 'Deny'
      ipSecurityRestrictions: [
        for (ip, i) in callerIps: {
          name: 'api-outbound-${i}'
          description: 'SkillOS API outbound IP'
          ipAddress: '${trim(ip)}/32'
          action: 'Allow'
          priority: 100 + i
        }
      ]
      // Kudu keeps its own (open) rule set so hosted build agents can deploy.
      scmIpSecurityRestrictionsUseMain: false
      scmIpSecurityRestrictionsDefaultAction: 'Allow'
    }
  }
}

output principalId string = site.identity.principalId
output defaultHostName string = site.properties.defaultHostName
