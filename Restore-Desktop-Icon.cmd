@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Desktop-Shortcut.ps1" -Restore
set "launcher_exit=%errorlevel%"
pause
exit /b %launcher_exit%
