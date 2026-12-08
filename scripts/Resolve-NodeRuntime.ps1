function Resolve-NodeRuntime([string]$InstallLocation, [switch]$Preview) {
    if ($InstallLocation) {
        $bundled = Join-Path $InstallLocation 'app/resources/cua_node/bin/node.exe'
        if (Test-Path -LiteralPath $bundled -PathType Leaf) {
            return $bundled
        }
    }

    $pathRuntime = Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue |
        Select-Object -First 1
    if ($pathRuntime) {
        if ($Preview) {
            return $pathRuntime.Source
        }

        # The desktop controller uses Node's built-in fetch and WebSocket.
        $supported = & $pathRuntime.Source -p 'Boolean(globalThis.fetch && globalThis.WebSocket)' 2>$null
        if ($LASTEXITCODE -eq 0 -and $supported -eq 'true') {
            return $pathRuntime.Source
        }
    }

    $location = if ($bundled) { "No bundled Node.js was found at '$bundled'. " } else { '' }
    $requirement = if ($Preview) { 'Node.js' } else { 'Node.js 22 or later with fetch and WebSocket enabled' }
    throw "${location}Install $requirement and put node.exe on PATH, then reopen the launcher."
}
