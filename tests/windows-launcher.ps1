param([Parameter(Mandatory)][string]$ReleaseRoot)

$ErrorActionPreference = 'Stop'
$fixture = Join-Path ([IO.Path]::GetTempPath()) ('ChatGPT package ' + [guid]::NewGuid())
$node = (Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
try {
    New-Item -ItemType Directory -Path (Join-Path $fixture 'app/resources/cua_node/bin') -Force | Out-Null
    New-Item -ItemType File -Path (Join-Path $fixture 'app/ChatGPT.exe') | Out-Null
    function Get-AppxPackage {
        param([string]$Name)
        if ($Name -ne 'OpenAI.Codex') { throw "Unexpected package '$Name'." }
        [pscustomobject]@{ InstallLocation = $fixture; PackageFullName = 'OpenAI.Codex_Test' }
    }

    $launch = Join-Path $ReleaseRoot 'scripts/Launch.ps1'
    $check = & $launch -CheckOnly -Console | ConvertFrom-Json
    if ($LASTEXITCODE -ne 0 -or $check.Runtime -ne $node -or !$check.PrerequisitesFound) {
        throw "Expected PATH runtime '$node', got '$($check.Runtime)' (exit $LASTEXITCODE)."
    }
    $bundled = Join-Path $fixture 'app/resources/cua_node/bin/node.exe'
    New-Item -ItemType File -Path $bundled | Out-Null
    $check = & $launch -CheckOnly -Console | ConvertFrom-Json
    if ($LASTEXITCODE -ne 0 -or $check.Runtime -ne $bundled) {
        throw "Expected bundled runtime '$bundled', got '$($check.Runtime)' (exit $LASTEXITCODE)."
    }

    & (Join-Path $ReleaseRoot 'scripts/Set-Intro-Language.cmd') vi
    if ($LASTEXITCODE -ne 0) { throw 'Could not set the intro language.' }
    $settings = Get-Content -Raw -LiteralPath (Join-Path $ReleaseRoot 'intro-settings.json') | ConvertFrom-Json
    if ($settings.language -ne 'vi') { throw 'Expected the language setting in the release root.' }
    Write-Output 'Windows launcher checks passed.'
} finally {
    Remove-Item -LiteralPath $fixture -Recurse -Force
}
