// Azure Communication Services email. ACS resources are 'global'; dataLocation
// pins the data at rest to India. Email:FromAddress must stay on a domain linked
// AND verified here, or ACS refuses every send — it is a hard rejection, not a
// deliverability warning, and the first thing to check when nothing arrives.

param communicationServiceName string
param emailServiceName string
param tags object
param keyVaultName string
param dataLocation string = 'India'

@description('An already-verified customer-managed domain on this email service, e.g. techlearns.com. Empty falls back to the Azure-managed domain alone.')
param customDomainName string = ''

resource emailService 'Microsoft.Communication/emailServices@2023-04-01' = {
  name: emailServiceName
  location: 'global'
  tags: tags
  properties: {
    dataLocation: dataLocation
  }
}

resource managedDomain 'Microsoft.Communication/emailServices/domains@2023-04-01' = {
  parent: emailService
  name: 'AzureManagedDomain'
  location: 'global'
  tags: tags
  properties: {
    domainManagement: 'AzureManaged'
    userEngagementTracking: 'Disabled'
  }
}

var hasCustomDomain = !empty(customDomainName)

// Built with resourceId() rather than declared `existing`: a customer-managed
// domain is verified by DNS records (SPF, DKIM, DKIM2) this template cannot
// create, so it is adopted here and never owned. The id is a compile-time
// string, which is what lets it sit inside a conditional.
var customDomainId = resourceId(
  'Microsoft.Communication/emailServices/domains',
  emailServiceName,
  customDomainName
)

resource communicationService 'Microsoft.Communication/communicationServices@2023-04-01' = {
  name: communicationServiceName
  location: 'global'
  tags: tags
  properties: {
    dataLocation: dataLocation
    // Both, when there is a custom domain. linkedDomains is DECLARATIVE — a
    // deployment that lists only the managed domain unlinks everything else,
    // and every send from the missing domain starts failing. Leaving a
    // hand-linked domain out of this array is therefore not a no-op.
    linkedDomains: union([managedDomain.id], hasCustomDomain ? [customDomainId] : [])
  }
}

resource vault 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}

resource connectionStringSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'acs-connection-string'
  properties: {
    value: communicationService.listKeys().primaryConnectionString
  }
}

// The domain the app sends FROM. The custom one wins where it exists: mail from
// DoNotReply@techlearns.com is what a student expects to see, and the
// azurecomm.net address is a fallback nobody recognises.
output mailFromSenderDomain string = hasCustomDomain
  ? customDomainName
  : managedDomain.properties.mailFromSenderDomain
