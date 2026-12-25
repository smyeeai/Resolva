param([Parameter(Mandatory)][ValidatePattern('^https://[a-zA-Z0-9.-]+$')][string]$Origin)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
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
$env:RESOLVA_ORIGIN=$Origin
docker compose up -d --wait db
if ($LASTEXITCODE -ne 0) { throw 'Database unavailable' }
node preflight.cjs
if ($LASTEXITCODE -ne 0) { throw 'Complete preflight checks before starting the trial service.' }
node server.cjs
