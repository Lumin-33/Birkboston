# Test rate-limit on /api/send-email by sending multiple requests rapidly.
# Usage example:
#   .\scripts\test-rate-limit.ps1 -Iterations 20 -DelayMs 100 -UseSecret -Secret 'lumin33_very_secret_key_for_email'

param(
  [string]$Url = 'http://localhost:3001/api/send-email',
  [int]$Iterations = 15,
  [int]$DelayMs = 0,
  [switch]$UseSecret,
  [string]$Secret = '',
  [string]$BearerToken = '',
  [string]$XForwardedFor = '',
  [string]$XShop = ''
)

Write-Host "Rate-limit test starting: $Iterations requests to $Url (delay ${DelayMs}ms)"

$headers = @{ 'Content-Type' = 'application/json' }
if ($UseSecret -and $Secret) { $headers['x-send-email-secret'] = $Secret }
if ($BearerToken) { $headers['Authorization'] = "Bearer $BearerToken" }
if ($XForwardedFor) { $headers['x-forwarded-for'] = $XForwardedFor }
if ($XShop) { $headers['x-shop'] = $XShop }

$payload = @{ to = 'jokast2023@gmail.com'; subject = 'Rate limit test'; htmlContent = '<p>Rate limit test</p>' } | ConvertTo-Json

$startAll = Get-Date
for ($i = 1; $i -le $Iterations; $i++) {
  $t0 = Get-Date
  try {
    $resp = Invoke-RestMethod -Uri $Url -Method Post -Headers $headers -Body $payload -TimeoutSec 30 -ErrorAction Stop
    $status = 200
    $bodyText = $resp | ConvertTo-Json -Depth 5
    $elapsed = (Get-Date) - $t0
    Write-Host "[$i] Status: $status  Time: ${($elapsed.TotalMilliseconds)}ms" -ForegroundColor Green
    Write-Host "    Body: $bodyText"
  } catch {
    $err = $_.Exception
    $resp = $err.Response
    if ($resp -ne $null) {
      try {
        $stream = $resp.GetResponseStream()
        $reader = New-Object System.IO.StreamReader($stream)
        $text = $reader.ReadToEnd()
        $code = $resp.StatusCode.Value__
        Write-Host "[$i] Status: $code" -ForegroundColor Yellow
        Write-Host "    Body: $text"
      } catch {
        Write-Host "[$i] Error reading response: $($_.Exception.Message)" -ForegroundColor Red
      }
    } else {
      Write-Host "[$i] Request failed: $($err.Message)" -ForegroundColor Red
    }
  }

  if ($DelayMs -gt 0) { Start-Sleep -Milliseconds $DelayMs }
}

$totalElapsed = (Get-Date) - $startAll
Write-Host "Test finished in ${($totalElapsed.TotalSeconds)}s"

Write-Host "Tip: set x-forwarded-for to a fixed IP to test per-IP limits, or provide a shop-scoped JWT + x-shop header to test per-shop limits."
