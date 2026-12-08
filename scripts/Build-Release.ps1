param(
    [string]$Ref = 'HEAD',
    [string]$Output = (Join-Path (Get-Location) 'chatgpt-live-windows.zip')
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$outputPath = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Output)
$files = @(
    'Start-ChatGPT.cmd', 'Preview.cmd', 'Restore.cmd', 'START-HERE.txt',
    'README.md', 'LICENSE', 'LICENSE.boot-hud.txt',
    'assets', 'src',
    'scripts/Desktop-Shortcut.ps1', 'scripts/Install-Desktop-Icon.cmd',
    'scripts/Launch.ps1', 'scripts/Preview.ps1', 'scripts/Resolve-NodeRuntime.ps1',
    'scripts/Restore-Desktop-Icon.cmd', 'scripts/Set-Intro-Language.cmd',
    'scripts/Set-Intro-Language.ps1', 'scripts/Start-ChatGPT.vbs', 'scripts/Verify-Port.ps1'
)

$commit = & git -C $root rev-parse --verify --end-of-options "$Ref^{commit}"
if ($LASTEXITCODE -ne 0) { throw "Could not resolve release ref '$Ref'." }
& git -C $root archive --format=zip --prefix=chatgpt-live-windows/ "--output=$outputPath" $commit -- @files
if ($LASTEXITCODE -ne 0) { throw "Could not build ZIP from '$Ref'." }
Write-Output $outputPath
