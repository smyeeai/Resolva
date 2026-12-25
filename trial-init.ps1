param()
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
if ($env:RESOLVA_ORIGIN) { throw 'Clear RESOLVA_ORIGIN before local initialization.' }
$listener = Get-NetTCPConnection -LocalPort 4317 -State Listen -ErrorAction SilentlyContinue
if ($listener) { throw 'Port 4317 is in use. Run initialization on the dedicated trial host.' }
if (!(Test-Path -LiteralPath '.db-password')) {
    $bytes=New-Object byte[] 32
    $rng=[System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {$rng.GetBytes($bytes)} finally {$rng.Dispose()}
    [BitConverter]::ToString($bytes).Replace('-','').ToLowerInvariant() | Set-Content -LiteralPath '.db-password' -Encoding ascii
}
if (!(Test-Path -LiteralPath '.push-keys')) {
    node -e "require('fs').writeFileSync('.push-keys',JSON.stringify(require('web-push').generateVAPIDKeys()),{flag:'wx'})"
    if ($LASTEXITCODE -ne 0) { throw 'Push key initialization failed' }
}
docker compose up -d --wait db
if ($LASTEXITCODE -ne 0) { throw 'Database unavailable' }
Write-Output 'Open http://127.0.0.1:4317/#register to create the first administrator.'
Write-Output 'Stop the local server with Ctrl+C after configuring email and verifying the account.'
node server.cjs
