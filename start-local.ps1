$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (!(Test-Path -LiteralPath '.db-password')) {
    throw 'Missing .db-password. Restore the original file for the existing database.'
}
docker compose up -d --wait db
if ($LASTEXITCODE -ne 0) { throw 'Start Docker Desktop and retry.' }
npm start

