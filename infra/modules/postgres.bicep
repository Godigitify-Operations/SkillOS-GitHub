// PostgreSQL Flexible Server. The API connects as the admin user because it
// runs EF migrations at startup; the full connection string goes straight
// into Key Vault and never appears as a deployment output.

param serverName string
param location string
param tags object
param adminLogin string
param databaseName string = 'skillos'
param keyVaultName string

@description('Availability zone ("1", "2", "3"), or empty to let Azure choose. Pin one when a deploy fails with SkuNotAvailable: the region can list B1ms while the zone Azure picks has no capacity for it.')
param availabilityZone string = ''

@secure()
param adminPassword string

// This is the absolute cost floor for Flexible Server: B1ms is the smallest
// SKU that exists, 32 GB the smallest storage, 7 days the shortest backup
// retention (that backup storage is free up to the provisioned size). The only
// thing cheaper is the 12-month Azure free account offer, which covers exactly
// this shape (750 h B1ms + 32 GB) — see infra/README.md.
resource server 'Microsoft.DBforPostgreSQL/flexibleServers@2024-08-01' = {
  name: serverName
  location: location
  tags: tags
  sku: {
    name: 'Standard_B1ms'
    tier: 'Burstable'
  }
  properties: {
    version: '16'
    availabilityZone: empty(availabilityZone) ? null : availabilityZone
    administratorLogin: adminLogin
    administratorLoginPassword: adminPassword
    storage: {
      storageSizeGB: 32
      // Disabled so storage (the per-GB meter) can never grow silently.
      // Re-enable when the data actually approaches 32 GB.
      autoGrow: 'Disabled'
    }
    backup: {
      backupRetentionDays: 7
      geoRedundantBackup: 'Disabled'
    }
    highAvailability: {
      mode: 'Disabled'
    }
  }
}

resource database 'Microsoft.DBforPostgreSQL/flexibleServers/databases@2024-08-01' = {
  parent: server
  name: databaseName
}

// App Service (multi-tenant) has no stable outbound IP, so allow Azure-internal
// traffic. Tighten to VNet integration + private access when the plan grows up.
resource allowAzureServices 'Microsoft.DBforPostgreSQL/flexibleServers/firewallRules@2024-08-01' = {
  parent: server
  name: 'AllowAllAzureServicesAndResourcesWithinAzureIps'
  properties: {
    startIpAddress: '0.0.0.0'
    endIpAddress: '0.0.0.0'
  }
}

resource vault 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}

resource connectionStringSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'postgres-connection-string'
  properties: {
    value: 'Host=${server.properties.fullyQualifiedDomainName};Database=${databaseName};Username=${adminLogin};Password=${adminPassword};Port=5432;SSL Mode=Require;Timeout=30;'
  }
  dependsOn: [
    database
  ]
}
