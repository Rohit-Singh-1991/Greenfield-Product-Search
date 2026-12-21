# SearchHub API acceptance checks for the deterministic 50,007-row local dataset.
# Run from the repository root after seeding MongoDB and starting the backend:
# powershell -ExecutionPolicy Bypass -File .\scripts\acceptance-check.ps1
$ErrorActionPreference = 'Stop'
$base = if ($env:SEARCH_URL) { $env:SEARCH_URL } else { 'http://localhost:8080/api/products/search' }
$passed = 0
$failed = 0
function Assert-True([bool]$Condition, [string]$Message) {
  if (-not $Condition) { throw $Message }
}
function Get-Search([string]$Query) {
  return Invoke-RestMethod -Method Get -Uri ($base + $Query) -TimeoutSec 30
}
function Assert-BadRequest([string]$Query, [string]$Label) {
  try {
    Invoke-RestMethod -Method Get -Uri ($base + $Query) -TimeoutSec 30 | Out-Null
    throw "$($Label): expected HTTP 400 but request succeeded"
  } catch {
    $status = 0
    if ($_.Exception.Response -and $_.Exception.Response.StatusCode) {
      $status = [int]$_.Exception.Response.StatusCode
    }
    if ($status -ne 400) { throw "$($Label): expected HTTP 400, got $status. $($_.Exception.Message)" }
  }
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
Run-Check 'Trimmed alpha + TOOLS returns exactly the three visible fixtures' {
  $r = Get-Search '?q=%20ALPHA%20&category=TOOLS&page=0&size=20'
  $ids = @($r.items | ForEach-Object { $_.id })
  Assert-True ($r.total -eq 3) "Expected total 3, got $($r.total)"
  Assert-True (($ids -join ',') -eq 'FIX-001,FIX-002,FIX-003') "Unexpected fixture IDs: $($ids -join ',')"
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
  $r = Get-Search '?q=alpha&category=OFFICE&page=0&size=20'
  $ids = @($r.items | ForEach-Object { $_.id })
  Assert-True ($r.total -eq 1 -and $ids[0] -eq 'FIX-007') "Unexpected result: $($ids -join ',')"
}
Run-Check 'Pagination page 0 returns first two stable fixture IDs and exact totals' {
  $r = Get-Search '?q=alpha&category=TOOLS&page=0&size=2'
  $ids = @($r.items | ForEach-Object { $_.id })
  Assert-True (($ids -join ',') -eq 'FIX-001,FIX-002') "Unexpected IDs: $($ids -join ',')"
  Assert-True ($r.total -eq 3 -and $r.totalPages -eq 2) "Unexpected totals: total=$($r.total), pages=$($r.totalPages)"
}
Run-Check 'Pagination page 1 returns the third fixture' {
  $r = Get-Search '?q=alpha&category=TOOLS&page=1&size=2'
  $ids = @($r.items | ForEach-Object { $_.id })
  Assert-True (($ids -join ',') -eq 'FIX-003' -and $r.total -eq 3 -and $r.totalPages -eq 2) "Unexpected page: $($ids -join ',')"
}
Run-Check 'Pagination page 2 is empty but retains exact total' {
  $r = Get-Search '?q=alpha&category=TOOLS&page=2&size=2'
  Assert-True (@($r.items).Count -eq 0 -and $r.total -eq 3 -and $r.totalPages -eq 2) 'Unexpected out-of-range page metadata'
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
