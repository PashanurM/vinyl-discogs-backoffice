param(
  [string]$BaseUrl = "http://localhost:1337"
)

$ErrorActionPreference = "Stop"

function Invoke-Json {
  param(
    [string]$Method,
    [string]$Url,
    [hashtable]$Body
  )

  $params = @{
    Method      = $Method
    Uri         = $Url
    ContentType = "application/json"
  }

  if ($null -ne $Body) {
    $params.Body = ($Body | ConvertTo-Json -Compress)
  }

  return Invoke-RestMethod @params
}

Write-Host "1. Load demo tenant"
$tenants = Invoke-Json GET "$BaseUrl/api/tenants"
$tenantId = $tenants.data[0].documentId
if (-not $tenantId) { throw "Demo tenant not found. Is Strapi running?" }
Write-Host "   tenantId=$tenantId"

Write-Host "2. Load demo product"
$products = Invoke-Json GET "$BaseUrl/api/products"
$productId = $products.data[0].documentId
Write-Host "   productId=$productId"

Write-Host "3. Search Discogs (mock)"
$search = Invoke-Json GET "$BaseUrl/api/discogs/search?tenantId=$tenantId&q=Daft%20Punk"
Write-Host "   mode=$($search.data.mode) results=$($search.data.results.Count)"

Write-Host "4. Attach release 123456"
$attached = Invoke-Json POST "$BaseUrl/api/products/$productId/attach-discogs-release" @{
  releaseId = "123456"
  tenantId  = $tenantId
}
Write-Host "   discogsReleaseId=$($attached.data.product.discogsReleaseId)"

Write-Host "5. Load sellable unit"
$units = Invoke-Json GET "$BaseUrl/api/sellable-units"
$unitId = $units.data[0].documentId
$sku = $units.data[0].sku
Write-Host "   unitId=$unitId sku=$sku"

Write-Host "6. Check Discogs completeness"
$check = Invoke-Json POST "$BaseUrl/api/sellable-units/$unitId/check-discogs-completeness" @{
  tenantId = $tenantId
}
Write-Host "   valid=$($check.data.completeness.valid)"

Write-Host "7-8. Publish Discogs listing"
$published = Invoke-Json POST "$BaseUrl/api/sellable-units/$unitId/publish-discogs" @{
  tenantId = $tenantId
}
Write-Host "   listing=$($published.data.published.externalListingId)"
Write-Host "   url=$($published.data.published.externalUrl)"

Write-Host "10-12. Simulate Discogs sale"
$sale = Invoke-Json POST "$BaseUrl/api/sellable-units/$unitId/simulate-discogs-sale" @{
  tenantId = $tenantId
}
Write-Host "   status=$($sale.data.stockUpdate.status) quantity=$($sale.data.stockUpdate.quantity)"

Write-Host "9. Sync events"
$events = Invoke-Json GET "$BaseUrl/api/marketplace-sync-events?sort=occurredAt:desc"
Write-Host "   events=$($events.data.Count)"
$events.data | Select-Object -First 8 action, status, message | Format-Table -AutoSize

Write-Host "Workflow completed."
