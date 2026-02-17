# test-drain.ps1
# PowerShell script to test Vercel Drain endpoint on Windows

Write-Host "🧪 Testing Vercel Drain endpoint..." -ForegroundColor Cyan
Write-Host ""

# Check if DRAIN_SIGNATURE_SECRET is set
if (-not $env:DRAIN_SIGNATURE_SECRET) {
    Write-Host "❌ Error: DRAIN_SIGNATURE_SECRET environment variable not set" -ForegroundColor Red
    Write-Host "Usage: `$env:DRAIN_SIGNATURE_SECRET='your_secret'; .\test-drain.ps1" -ForegroundColor Yellow
    exit 1
}

# Run TypeScript test script using npx
Write-Host "Running test script..." -ForegroundColor Gray
npx tsx scripts/test-vercel-drain.ts

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ Test completed successfully!" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "❌ Test failed with exit code $LASTEXITCODE" -ForegroundColor Red
}
