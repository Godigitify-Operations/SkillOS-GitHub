// Log Analytics workspace + workspace-based Application Insights.
// The API picks the connection string up from APPLICATIONINSIGHTS_CONNECTION_STRING.

param logAnalyticsName string
param appInsightsName string
param location string
param tags object

resource logAnalytics 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: logAnalyticsName
  location: location
  tags: tags
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    // 30 days is the free retention window on pay-as-you-go; the daily cap
    // (~0.5 GB ≈ ₹250/mo worst case, ~zero at current traffic) keeps ingestion
    // from ever becoming an open-ended bill. Raise both when traffic is real.
    retentionInDays: 30
    workspaceCapping: {
      dailyQuotaGb: json('0.5')
    }
  }
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: appInsightsName
  location: location
  tags: tags
  kind: 'web'
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logAnalytics.id
  }
}

output appInsightsConnectionString string = appInsights.properties.ConnectionString
