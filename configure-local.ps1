param(
    [ValidatePattern('^[a-f0-9]{24}$')][string]$Workspace,
    [Parameter(Mandatory)][ValidateSet('email','ai','identity')][string]$Service
)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
function Read-ResolvaSecret([string]$Prompt) {
    $value = Read-Host $Prompt -AsSecureString
    return [Net.NetworkCredential]::new('', $value).Password
}
if ($Service -eq 'identity') {
    $Workspace='000000000000000000000000'
    $Service='email'
    $address=Read-Host 'Account verification sender address'
    $account=Read-Host 'SMTP login name (Enter for sender address)'
    $smtp=Read-Host 'SMTP host'
    $port=Read-Host 'SMTP port (465 or 587, default 465)'
    if (!$port) { $port=465 }
    if (!$address.Contains('@') -or !$smtp -or $port -notin @('465','587')) { throw 'Invalid SMTP settings' }
    $config=@{address=$address;user=$account;smtpHost=$smtp;smtpPort=[int]$port;password=(Read-ResolvaSecret 'Sender app password')}
    if (!$config.password) { throw 'Missing app password' }
} elseif (!$Workspace -or $Workspace -eq '000000000000000000000000') { throw 'Workspace ID required' }
elseif ($Service -eq 'email') {
    $address=Read-Host 'Support email'
    $account=Read-Host 'Login name (Enter for email)'
    $imap=Read-Host 'IMAP host (TLS 993)'
    $smtp=Read-Host 'SMTP host'
    $port=Read-Host 'SMTP port (465 or 587, default 465)'
    if (!$port) { $port=465 }
    if (!$address.Contains('@') -or !$imap -or !$smtp -or $port -notin @('465','587') -or $smtp -eq '127.0.0.1' -or $imap -eq '127.0.0.1') { throw 'Invalid mail settings' }
    $config=@{address=$address;user=$account;imapHost=$imap;smtpHost=$smtp;smtpPort=[int]$port;password=(Read-ResolvaSecret 'Mailbox app password')}
    if (!$config.password) { throw 'Missing app password' }
} else {
    $endpoint=Read-Host 'HTTPS chat completions URL'
    $model=Read-Host 'Model ID'
    if (!$endpoint.StartsWith('https://') -or !$model) { throw 'Invalid AI settings' }
    $config=@{url=$endpoint;model=$model;key=(Read-ResolvaSecret 'API key')}
}
$path=Join-Path $PSScriptRoot ".providers.$Workspace.$Service.dpapi"
if ((Test-Path -LiteralPath $path) -and (Read-Host 'Replace existing configuration? Type YES') -cne 'YES') { return }
$payload=ConvertTo-Json -InputObject $config -Compress
$secret=ConvertTo-SecureString -AsPlainText $payload -Force
ConvertFrom-SecureString $secret | Set-Content -LiteralPath $path -Encoding ascii
Write-Output 'Saved for this Windows user. Refresh Resolva settings.'

