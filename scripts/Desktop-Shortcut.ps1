param([switch]$Restore)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$desktop = [Environment]::GetFolderPath('Desktop')
$link = Join-Path $desktop 'ChatGPT.lnk'
$stateDir = Join-Path $projectRoot 'local-state'
$backup = Join-Path $stateDir 'ChatGPT.original.lnk'
$record = Join-Path $stateDir 'shortcut.json'
$wscript = Join-Path $env:WINDIR 'System32/wscript.exe'
$launcher = '"' + (Join-Path $PSScriptRoot 'Start-ChatGPT.vbs') + '"'

function Get-ShortcutHash([string]$Path) {
    $sha = [Security.Cryptography.SHA256]::Create()
    $stream = [IO.File]::OpenRead($Path)
    try {
        [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-', '')
    } finally {
        $stream.Dispose()
        $sha.Dispose()
    }
}

if ($Restore -and !(Test-Path -LiteralPath $record)) {
    Write-Output 'No shortcut installation is recorded for this folder.'
    exit
}

New-Item -ItemType Directory -Path $stateDir -Force | Out-Null
$lock = [IO.File]::Open((Join-Path $stateDir 'shortcut.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
$stagedLink = Join-Path $desktop ('.chatgpt-live-' + [guid]::NewGuid().ToString('N') + '.lnk')
$stagedRecord = Join-Path $stateDir 'shortcut.pending'
$replacedLink = $stagedLink + '.previous'
$replacedRecord = $stagedRecord + '.previous'
try {
    $saved = $null
    $previousRecord = $null
    $hasLink = Test-Path -LiteralPath $link
    $originalInPlace = $false
    if (Test-Path -LiteralPath $record) {
        $previousRecord = [IO.File]::ReadAllText($record)
        $saved = ConvertFrom-Json -InputObject $previousRecord
        if (!$saved -or $saved.hash -notmatch '^[A-Fa-f0-9]{64}$' -or $saved.path -ne $link) {
            throw 'The saved shortcut record does not match this Desktop. Use the original launcher folder and Windows account.'
        }
        $originalPresent = Test-Path -LiteralPath $backup
        if ($null -ne $saved.originalPresent) {
            $originalPresent = $saved.originalPresent -eq $true
        }
        if ($hasLink) {
            $currentHash = Get-ShortcutHash $link
            if ($currentHash -ne $saved.hash) {
                $originalInPlace = $originalPresent -and (Test-Path -LiteralPath $backup) -and $currentHash -eq (Get-ShortcutHash $backup)
                if (!$originalInPlace) {
                    throw 'The current ChatGPT shortcut has changed. It has been left in place. The saved original, if any, is in local-state.'
                }
            }
        }
    }

    if ($Restore) {
        if (!$saved) {
            Write-Output 'No shortcut installation is recorded for this folder.'
            return
        }
        if ($originalPresent) {
            if (!(Test-Path -LiteralPath $backup)) { throw 'The saved original shortcut is missing from local-state.' }
            if (!$originalInPlace) {
                Copy-Item -LiteralPath $backup -Destination $stagedLink
                if ($hasLink) { [IO.File]::Replace($stagedLink, $link, $replacedLink) }
                else { [IO.File]::Move($stagedLink, $link) }
            }
            Write-Output 'The original ChatGPT desktop shortcut was restored.'
        } elseif ($hasLink) {
            Remove-Item -LiteralPath $link
            Write-Output 'The ChatGPT Live desktop shortcut was removed.'
        } else {
            Write-Output 'The ChatGPT Live desktop shortcut is already gone.'
        }
        Remove-Item -LiteralPath $record
        return
    }

    $shell = New-Object -ComObject WScript.Shell
    if ($saved -and $hasLink -and !$originalInPlace) {
        $current = $shell.CreateShortcut($link)
        if ($current.TargetPath -eq $wscript -and $current.Arguments -eq $launcher) {
            Write-Output 'The ChatGPT desktop shortcut is already set up.'
            return
        }
    }

    $package = Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1
    if (!$package) { throw 'Install ChatGPT Desktop from Microsoft Store before setting up the shortcut.' }
    $exe = Join-Path $package.InstallLocation 'app/ChatGPT.exe'
    $icon = Join-Path $projectRoot 'assets/codex.ico'
    Add-Type -AssemblyName System.Drawing
    $ico = [Drawing.Icon]::ExtractAssociatedIcon($exe)
    try {
        $stream = [IO.File]::Create($icon)
        try { $ico.Save($stream) } finally { $stream.Dispose() }
    } finally { $ico.Dispose() }

    if (!$saved) {
        $originalPresent = $hasLink
        if ($hasLink) {
            $current = $shell.CreateShortcut($link)
            if ($current.TargetPath -eq $wscript -and $current.Arguments -match 'Start-ChatGPT\.vbs"?$') {
                throw 'This Desktop already has a launcher shortcut without a matching record. Move that shortcut aside, then run this installer again.'
            }
            Copy-Item -LiteralPath $link -Destination $backup -Force
        }
    }

    $shortcut = $shell.CreateShortcut($stagedLink)
    $shortcut.TargetPath = $wscript
    $shortcut.Arguments = $launcher
    $shortcut.WorkingDirectory = $projectRoot
    $shortcut.IconLocation = $icon + ',0'
    $shortcut.Description = 'ChatGPT - Intro and live background'
    $shortcut.Save()
    $newRecord = @{ path = $link; hash = Get-ShortcutHash $stagedLink; originalPresent = $originalPresent } | ConvertTo-Json
    [IO.File]::WriteAllText($stagedRecord, $newRecord)
    if ($saved) { [IO.File]::Replace($stagedRecord, $record, $replacedRecord) }
    else { [IO.File]::Move($stagedRecord, $record) }
    try {
        if ($hasLink) { [IO.File]::Replace($stagedLink, $link, $replacedLink) }
        else { [IO.File]::Move($stagedLink, $link) }
    } catch {
        if ($saved) { [IO.File]::WriteAllText($record, $previousRecord) }
        else { Remove-Item -LiteralPath $record }
        throw
    }
    Write-Output 'Shortcut ready. Use ChatGPT on your Desktop to open ChatGPT Live.'
} finally {
    foreach ($temp in $stagedLink, $stagedRecord, $replacedLink, $replacedRecord) {
        if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -ErrorAction SilentlyContinue }
    }
    $lock.Dispose()
}
