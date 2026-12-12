// Key Vault (RBAC mode) holding every secret the API reads. Secrets that
// depend on other resources (postgres connection string, ACS connection
// string) are written by the module that owns the resource; only the
// caller-supplied secrets are stored here.

param name string
param location string
param tags object

@secure()
param jwtSecretKey string

@secure()
param hangfireDashboardToken string

@secure()
@description('Authentication:Google:ClientSecret — the GOCSPX-… value from the OAuth client. OPTIONAL: empty creates no secret at all, which is the right state until a client exists, because an empty secret would still resolve and so would make GoogleAuthSettings.IsConfigured true with a credential Google rejects. Set it together with googleClientId in pipelines/vars/prod.yml.')
param googleClientSecret string = ''

@secure()
@description('Authentication:GitHub:ClientSecret — the client secret from the GitHub OAuth App. OPTIONAL: empty creates no secret at all. Set it together with githubClientId in pipelines/vars/prod.yml.')
param githubClientSecret string = ''

@secure()
@description('RapidApi:Judge0:ApiKey on the JudgeBox site — the RapidAPI subscription key for Judge0. OPTIONAL: empty creates no secret. Set it together with judgeBoxInternalApiKey; the JudgeBox pipeline refuses to deploy until both exist.')
param judgeBoxRapidApiKey string = ''

@secure()
@description('The shared X-JudgeBox-Key secret. Read by BOTH sites: JudgeBox as RapidApi:Judge0:InternalApiKey, the API as JudgeBox:InternalApiKey. OPTIONAL: empty creates no secret.')
param judgeBoxInternalApiKey string = ''

// The Google Maps browser key is NOT here. It is inlined into the JS bundle by `next build`, so it
// has to be a real string on the build agent — a vault reference has no App Service to resolve it
// there — and it is public the moment the bundle ships. It lives in the pipeline's variable group.

resource vault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: name
  location: location
  tags: tags
  properties: {
    sku: {
      family: 'A'
      name: 'standard'
    }
    tenantId: tenant().tenantId
    enableRbacAuthorization: true
    enableSoftDelete: true
    softDeleteRetentionInDays: 90
  }
}

resource jwtSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'jwt-secret-key'
  properties: {
    value: jwtSecretKey
  }
}

resource hangfireSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'hangfire-dashboard-token'
  properties: {
    value: hangfireDashboardToken
  }
}

// Conditional, unlike the two above: "Continue with Google" is optional, and a secret holding an
// empty string is not the same as no secret. The pipeline writes the Key Vault reference only when
// googleClientId is set, so this resource and that setting appear and disappear together.
resource googleSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = if (!empty(googleClientSecret)) {
  parent: vault
  name: 'google-client-secret'
  properties: {
    value: googleClientSecret
  }
}

resource githubSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = if (!empty(githubClientSecret)) {
  parent: vault
  name: 'github-client-secret'
  properties: {
    value: githubClientSecret
  }
}

// Conditional for the same reason as the OAuth secrets: a secret holding an empty string resolves,
// and JudgeBox would then start with an internal key that matches nothing (or, worse, an empty
// RapidAPI key that fails every run upstream).
resource judgeBoxRapidApiSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = if (!empty(judgeBoxRapidApiKey)) {
  parent: vault
  name: 'judgebox-rapidapi-key'
  properties: {
    value: judgeBoxRapidApiKey
  }
}

resource judgeBoxInternalSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = if (!empty(judgeBoxInternalApiKey)) {
  parent: vault
  name: 'judgebox-internal-api-key'
  properties: {
    value: judgeBoxInternalApiKey
  }
}

output name string = vault.name
