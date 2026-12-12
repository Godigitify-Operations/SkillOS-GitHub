// Public brand assets — the images an email has to load from somewhere.
//
// It exists for one reason: a mail client cannot read the app's /public folder.
// An <img> in an email needs an absolute, unauthenticated URL that will still
// resolve years after the mail was sent, and inlining the logo as base64 is
// worse — Gmail strips data: URIs in <img>, and the ones that don't strip it
// count the bytes against the 102KB clipping limit.
//
// SCOPE: brand assets used by EMAIL (and anything else that must be reachable
// without a session). Everything the web app itself renders belongs in
// skillos-web/public — Next.js fingerprints, compresses and CDN-caches
// those far better than a bare blob container does.

param storageAccountName string
param location string
param tags object
param keyVaultName string

@description('Container for brand assets. Public at BLOB level: anyone with the exact URL reads the file, but nobody can list the container.')
param brandContainerName string = 'brand'

@description('Default container for handlers that persist public files. Public at blob level; container listing remains disabled.')
param publicAssetsContainerName string = 'public-assets'

@description('Default container for private files such as a future document vault. Reads require authorization or a SAS URL.')
param privateDocumentsContainerName string = 'private-documents'

@description('Allowed origins for direct browser-to-Blob SAS requests (e.g. lecture media and assignment uploads). Pass per environment via main.<env>.bicepparam — keep in sync with corsAllowedOrigins in pipelines/vars/<env>.yml.')
param allowedCorsOrigins array = []

resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: storageAccountName
  location: location
  tags: tags
  sku: {
    name: 'Standard_LRS'
  }
  kind: 'StorageV2'
  properties: {
    accessTier: 'Hot'
    supportsHttpsTrafficOnly: true
    minimumTlsVersion: 'TLS1_2'
    // Required for the container below. Without it Azure refuses the public
    // access level outright, rather than quietly downgrading it.
    allowBlobPublicAccess: true
  }
}

resource blobService 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01' = {
  parent: storage
  name: 'default'
  properties: empty(allowedCorsOrigins)
    ? {}
    : {
        cors: {
          corsRules: [
            {
              allowedOrigins: allowedCorsOrigins
              allowedMethods: [
                'GET'
                'HEAD'
                'OPTIONS'
                'PUT'
              ]
              allowedHeaders: [
                '*'
              ]
              exposedHeaders: [
                '*'
              ]
              maxAgeInSeconds: 3600
            }
          ]
        }
      }
}

resource brandContainer 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobService
  name: brandContainerName
  properties: {
    // 'Blob', never 'Container'. Both serve the file anonymously; 'Container'
    // also lets anyone enumerate every blob in it, which turns a logo bucket
    // into a directory listing of whatever else gets dropped here later.
    publicAccess: 'Blob'
  }
}

// Storage:PublicContainer — available to feature handlers that accept public files.
resource publicAssetsContainer 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobService
  name: publicAssetsContainerName
  properties: {
    publicAccess: 'Blob'
  }
}

// Storage:PrivateContainer. 'None' means reads require authorization or a signed URL.
resource privateDocumentsContainer 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobService
  name: privateDocumentsContainerName
  properties: {
    publicAccess: 'None'
  }
}

resource vault 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}

// Same shape as communication.bicep's acs-connection-string: the pipeline writes the pointer
// (`@Microsoft.KeyVault(...)`) into Storage:ConnectionString, never the value itself.
resource storageConnectionStringSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'storage-connection-string'
  properties: {
    value: 'DefaultEndpointsProtocol=https;AccountName=${storageAccountName};AccountKey=${storage.listKeys().keys[0].value};EndpointSuffix=core.windows.net'
  }
}

@description('Base URL for a brand asset, e.g. {brandBaseUrl}/logo.png. The email template hard-codes this — see NotificationTemplateConfiguration.')
output brandBaseUrl string = '${storage.properties.primaryEndpoints.blob}${brandContainerName}'
