$ErrorActionPreference='Stop'
try {
 $package=Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1
 . (Join-Path $PSScriptRoot 'Resolve-NodeRuntime.ps1')
 $runtime=Resolve-NodeRuntime $package.InstallLocation -Preview
 $projectRoot=Split-Path -Parent $PSScriptRoot
 & $runtime (Join-Path $projectRoot 'src/preview-server.mjs')
 exit $LASTEXITCODE
} catch { Write-Host $_.Exception.Message; Read-Host 'Press Enter to close'; exit 1 }
