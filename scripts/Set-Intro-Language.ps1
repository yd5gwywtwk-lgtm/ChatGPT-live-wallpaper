param([ValidateSet('en', 'vi')][string]$Language)

$ErrorActionPreference = 'Stop'
$settingsPath = Join-Path (Split-Path -Parent $PSScriptRoot) 'intro-settings.json'

if (!$Language) {
    $current = 'English'
    if (Test-Path -LiteralPath $settingsPath) {
        try {
            $settings = Get-Content -LiteralPath $settingsPath -Raw | ConvertFrom-Json
            if ($settings.language -ceq 'vi') {
                $current = 'Vietnamese'
            }
        } catch {
            Write-Host 'The saved setting could not be read. English is active by default.'
        }
    }
    Write-Host "Current intro language: $current"
    Write-Host '1. English'
    Write-Host '2. Vietnamese'
    $selection = Read-Host 'Choose 1 or 2, or press Enter to keep the current language'
    switch ($selection) {
        '1' { $Language = 'en' }
        '2' { $Language = 'vi' }
        '' { exit 0 }
        default { throw 'Enter 1 for English or 2 for Vietnamese.' }
    }
}

$json = @{ language = $Language.ToLowerInvariant() } | ConvertTo-Json
[IO.File]::WriteAllText($settingsPath, $json + [Environment]::NewLine)
$displayLanguage = if ($Language -eq 'vi') { 'Vietnamese' } else { 'English' }
Write-Host "Intro language saved: $displayLanguage."
Write-Host 'Select Replay intro in the browser preview, or quit ChatGPT and reopen it with the launcher.'
