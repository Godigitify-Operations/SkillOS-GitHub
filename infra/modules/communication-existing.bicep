// Adopts an Azure Communication Services resource that already exists in this resource group,
// instead of creating SkillOS's own. Prod uses acs-techlearns-lms-prod, whose email service already
// has a verified domain (techlearns.in) with a DoNotReply sender.
//
// Everything here is `existing`: the ACS resource, its email service and its domain are referenced,
// never declared, so this deployment cannot change their linked domains or settings. The only thing
// written is SkillOS's own Key Vault secret. The connection string carries the ACS access key, which
// is now shared with the service that owns the resource — rotating that key breaks both until the
// secret is rewritten (rerun this deployment).

param communicationServiceName string
param emailServiceName string
param domainName string
param keyVaultName string

resource communicationService 'Microsoft.Communication/communicationServices@2023-04-01' existing = {
  name: communicationServiceName
}

resource emailService 'Microsoft.Communication/emailServices@2023-04-01' existing = {
  name: emailServiceName
}

resource domain 'Microsoft.Communication/emailServices/domains@2023-04-01' existing = {
  parent: emailService
  name: domainName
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

output mailFromSenderDomain string = domain.properties.mailFromSenderDomain
