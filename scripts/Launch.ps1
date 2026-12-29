param([switch]$Restore,[switch]$CheckOnly,[int]$AttachPort=0,[int]$AttachPid=0,[switch]$Console)
$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
function Write-LauncherLog([string]$Line) {
 try {
  $path = Join-Path $projectRoot 'launcher.log'
  $log = Get-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue
  if ($log -and $log.Length -ge 1MB) {
   Move-Item -LiteralPath $path -Destination ($path + '.1') -Force -ErrorAction Stop
  }
  Add-Content -LiteralPath $path -Value $Line -Encoding UTF8 -ErrorAction Stop
 } catch {
  Write-Warning "Could not update launcher.log: $($_.Exception.Message)" -WarningAction Continue
 }
}
try {
 $package=Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1
 if(-not $package) { throw 'ChatGPT Desktop from Microsoft Store was not found for this Windows account.' }
 $exe=Join-Path $package.InstallLocation 'app/ChatGPT.exe'
 if(-not (Test-Path -LiteralPath $exe -PathType Leaf)) { throw 'The OpenAI.Codex package layout changed. ChatGPT.exe was not found under app/.' }
 . (Join-Path $PSScriptRoot 'Resolve-NodeRuntime.ps1')
 $node=Resolve-NodeRuntime $package.InstallLocation
 $sessionPath=Join-Path $projectRoot 'session.json'
 if($CheckOnly) { [pscustomobject]@{Package=$package.PackageFullName;Executable=$exe;Runtime=$node;PrerequisitesFound=$true;ColdLaunchVerified=$false} | ConvertTo-Json; exit 0 }
 if($AttachPort -gt 0 -and $AttachPid -gt 0) { $port=$AttachPort; $appProcess=$AttachPid }
 elseif($Restore) {
  if(-not (Test-Path -LiteralPath $sessionPath)) { throw 'No active launcher session was found. If the effects are still visible, press Ctrl+Alt+B in ChatGPT.' }
  $state=Get-Content -LiteralPath $sessionPath -Raw | ConvertFrom-Json
  $port=[int]$state.port; $appProcess=[int]$state.pid
 } else {
  $existing=@(Get-CimInstance Win32_Process -Filter "Name = 'ChatGPT.exe'" | Where-Object { $_.ExecutablePath -eq $exe -and $_.CommandLine -notlike '*--type=*' })
  $attachable=@(foreach($candidate in $existing) {
   if($candidate.CommandLine -notmatch '--remote-debugging-port=(\d+)(?:\s|$)') { continue }
   $candidatePort=[int]$Matches[1]
   $candidatePid=[int]$candidate.ProcessId
   try {
    & (Join-Path $PSScriptRoot 'Verify-Port.ps1') -Port $candidatePort -AppPid $candidatePid -ExpectedPath $exe
   } catch { continue }
   $running=Get-Process -Id $candidatePid -ErrorAction SilentlyContinue
   if($running) {
    [pscustomobject]@{Port=$candidatePort; AppPid=$candidatePid; HasWindow=($running.MainWindowHandle -ne 0)}
   }
  })
  if($attachable.Count -gt 1) {
   $attachable=@($attachable | Where-Object HasWindow)
   if($attachable.Count -ne 1) { throw 'Several ChatGPT instances are open. Save your work, quit ChatGPT completely, then open Start-ChatGPT.cmd again.' }
  }
  if($attachable.Count -eq 1) {
   $port=$attachable[0].Port; $appProcess=$attachable[0].AppPid
  } elseif($existing.Count) {
   throw 'ChatGPT is already running in its normal mode. Save your work, quit ChatGPT completely, then open Start-ChatGPT.cmd again.'
  }
  else {
  $listener=[Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,0);$listener.Start();$port=$listener.LocalEndpoint.Port;$listener.Stop()
  Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
[ComImport,Guid("2E941141-7F97-4756-BA1D-9DECDE894A3D"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAppActivation { [PreserveSig] int ActivateApplication([MarshalAs(UnmanagedType.LPWStr)] string id,[MarshalAs(UnmanagedType.LPWStr)] string args,uint options,out uint pid); }
public static class StoreLauncher {
 public static uint Open(string id,string args){var type=Type.GetTypeFromCLSID(new Guid("45BA127D-10A8-46EA-8AB7-56EA9078943C"));var instance=Activator.CreateInstance(type);try{uint pid;int hr=((IAppActivation)instance).ActivateApplication(id,args,0,out pid);Marshal.ThrowExceptionForHR(hr);return pid;}finally{Marshal.ReleaseComObject(instance);}}
}
'@
  $appProcess=[StoreLauncher]::Open(($package.PackageFamilyName+'!App'),('--remote-debugging-address=127.0.0.1 --remote-debugging-port='+$port))
  }
 }
 $inject=Join-Path $projectRoot 'src/controller.mjs'
 $arguments=@($inject,$port,$appProcess,$exe)
 if($Restore) { $arguments+='--restore' }
 $ErrorActionPreference='Continue'
 & $node @arguments 2>&1 | ForEach-Object { $line=$_.ToString(); Write-LauncherLog $line; if($Console){Write-Host $line} }
 $resultCode=$LASTEXITCODE
 $ErrorActionPreference='Stop'
 if($resultCode -ne 0) { throw 'The launcher could not apply the effects. See launcher.log in the launcher folder. To use ChatGPT normally, quit it completely and reopen it from Start.' }
} catch {
 $message=$_.Exception.Message
 Write-LauncherLog $message
 if($Console) { Write-Error $message }
 else { Add-Type -AssemblyName PresentationFramework; [void][Windows.MessageBox]::Show($message,'ChatGPT Live') }
 exit 1
}
