# SearchHub API acceptance checks for the deterministic 50,007-row local dataset.
# Run from the repository root after seeding MongoDB and starting the backend:
# powershell -ExecutionPolicy Bypass -File .\scripts\acceptance-check.ps1
$ErrorActionPreference = 'Stop'
$base = if ($env:SEARCH_URL) { $env:SEARCH_URL } else { 'http://localhost:8080/api/products/search' }
Write-Host "Target API: $base"
$passed = 0
$failed = 0

function Assert-True([bool]$Condition, [string]$Message) {
  if (-not $Condition) { throw $Message }
}
function Get-Search([string]$Query) {
  return Invoke-RestMethod -Method Get -Uri ($base + $Query) -TimeoutSec 30
}
function Assert-BadRequest([string]$Query, [string]$Label) {
  $responseReceived = $false
  try {
    Invoke-RestMethod -Method Get -Uri ($base + $Query) -TimeoutSec 30 | Out-Null
    $responseReceived = $true
  } catch {
    $status = 0
    if ($_.Exception.Response -and $_.Exception.Response.StatusCode) {
      try { $status = [int]$_.Exception.Response.StatusCode } catch { $status = [int]$_.Exception.Response.StatusCode.value__ }
    }
    if ($status -ne 400) { throw "$($Label): expected HTTP 400, got $status. $($_.Exception.Message)" }
  }
  if ($responseReceived) { throw "$($Label): expected HTTP 400 but request succeeded" }
}
function Run-Check([string]$Name, [scriptblock]$Action) {
  try {
    & $Action
    Write-Host "PASS  $Name" -ForegroundColor Green
    $script:passed++
  } catch {
    Write-Host "FAIL  $Name - $($_.Exception.Message)" -ForegroundColor Red
    $script:failed++
  }
}

# These fixture-specific prefixes avoid collisions with generated "Alpha <product>" rows.
Run-Check 'Active Alpha Drill fixtures return exactly FIX-001 and FIX-002' {
  $r = Get-Search '?q=alpha%20drill&category=TOOLS&page=0&size=20'
  $ids = @($r.items | ForEach-Object { $_.id })
  Assert-True ($r.total -eq 2 -and ($ids -join ',') -eq 'FIX-001,FIX-002') "Unexpected result: IDs=$($ids -join ','), total=$($r.total)"
}
Run-Check 'Active Alpha Driver fixture returns FIX-003 only' {
  $r = Get-Search '?q=alpha%20driver&category=TOOLS&page=0&size=20'
  $ids = @($r.items | ForEach-Object { $_.id })
  Assert-True ($r.total -eq 1 -and ($ids -join ',') -eq 'FIX-003') "Unexpected result: IDs=$($ids -join ','), total=$($r.total)"
}
Run-Check 'Hidden Alpha fixture is excluded from search' {
  $r = Get-Search '?q=alpha%20hidden&category=TOOLS&page=0&size=20'
  Assert-True ($r.total -eq 0 -and @($r.items).Count -eq 0) "Hidden fixture unexpectedly returned: $($r.total)"
}
Run-Check 'Literal plus sign matches A+B only' {
  $r = Get-Search '?q=A%2BB&page=0&size=20'
  $ids = @($r.items | ForEach-Object { $_.id })
  Assert-True ($r.total -eq 1 -and $ids.Count -eq 1 -and $ids[0] -eq 'FIX-005') "Unexpected result: $($ids -join ',') total=$($r.total)"
}
Run-Check 'Regex metacharacters are treated literally' {
  $r = Get-Search '?q=%2E%2A&page=0&size=20'
  Assert-True ($r.total -eq 0 -and @($r.items).Count -eq 0) "Expected no matches, got total $($r.total)"
}
Run-Check 'Category filter combines with prefix search' {
  $r = Get-Search '?q=alpha&category=OFFICE&page=0&size=100'
  Assert-True ($r.total -eq 1573 -and @($r.items).Count -eq 100) "Unexpected OFFICE prefix count/page size: total=$($r.total), returned=$(@($r.items).Count)"
  Assert-True (@($r.items | Where-Object { $_.category -ne 'OFFICE' }).Count -eq 0) 'Category filter returned a non-OFFICE product'
  $fixtureFirst = Get-Search '?q=alpha%20notebook&category=OFFICE&page=0&size=100'
  $fixtureFound = $false
  for ($p = 0; $p -lt $fixtureFirst.totalPages; $p++) {
    $fixturePage = if ($p -eq 0) { $fixtureFirst } else { Get-Search "?q=alpha%20notebook&category=OFFICE&page=$p&size=100" }
    if (@($fixturePage.items | Where-Object { $_.id -eq 'FIX-007' }).Count -gt 0) { $fixtureFound = $true; break }
  }
  Assert-True $fixtureFound 'FIX-007 was not found on any page of its more-specific OFFICE prefix'
  $beyondLastPage = Get-Search "?q=alpha%20notebook&category=OFFICE&page=$($fixtureFirst.totalPages)&size=100"
  Assert-True (@($beyondLastPage.items).Count -eq 0 -and $beyondLastPage.total -eq $fixtureFirst.total -and $beyondLastPage.totalPages -eq $fixtureFirst.totalPages) 'Valid page beyond the last page must be empty and preserve exact totals'
}
Run-Check 'Pagination returns stable, distinct pages with exact totals' {
  $pages = @()
  foreach ($page in 0..2) {
    $pages += ,(Get-Search "?q=alpha&category=TOOLS&page=$page&size=2")
  }
  $ids0 = @($pages[0].items | ForEach-Object { $_.id })
  $ids1 = @($pages[1].items | ForEach-Object { $_.id })
  $ids2 = @($pages[2].items | ForEach-Object { $_.id })
  Assert-True ($ids0.Count -eq 2 -and $ids1.Count -eq 2 -and $ids2.Count -eq 2) 'Expected two results on each of the first three pages'
  Assert-True (@($ids0 + $ids1 + $ids2 | Select-Object -Unique).Count -eq 6) 'Page IDs are not distinct'
  foreach ($r in $pages) {
    Assert-True ($r.total -eq 1569 -and $r.totalPages -eq 785) "Unexpected pagination metadata: total=$($r.total), pages=$($r.totalPages)"
  }
  Assert-True (($ids0 -join ',') -eq 'LOAD-000001,LOAD-000181') "Unexpected page 0 IDs: $($ids0 -join ',')"
  Assert-True (($ids1 -join ',') -eq 'LOAD-000361,LOAD-000541') "Unexpected page 1 IDs: $($ids1 -join ',')"
}
Run-Check 'Invalid page, size, category, query length and nonnumeric size return 400' {
  Assert-BadRequest '?page=-1' 'negative page'
  Assert-BadRequest '?page=1001' 'page over maximum'
  Assert-BadRequest '?size=0' 'size zero'
  Assert-BadRequest '?size=101' 'size over maximum'
  Assert-BadRequest '?category=TO' 'invalid category'
  Assert-BadRequest ('?q=' + ('x' * 81)) 'query over 80 chars'
  Assert-BadRequest '?size=abc' 'nonnumeric size'
}
Run-Check 'No-match response has zero total and zero pages' {
  $r = Get-Search '?q=definitely-no-such-product-xyz&page=0&size=20'
  Assert-True (@($r.items).Count -eq 0 -and $r.total -eq 0 -and $r.totalPages -eq 0) "Unexpected empty response: total=$($r.total), pages=$($r.totalPages)"
}
Write-Host ''
Write-Host "Acceptance summary: $passed passed; $failed failed."
if ($failed -gt 0) { exit 1 }
