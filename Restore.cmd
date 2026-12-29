@echo off
powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -File "%~dp0scripts\Launch.ps1" -Restore -Console
set "restoreResult=%errorlevel%"
echo Restore.cmd and Ctrl+Alt+B remove effects only. --remote-debugging-port can stay open.
echo To close it, quit ChatGPT from the system tray, then reopen normally from Start.
if "%restoreResult%"=="0" (timeout /t 10 /nobreak >nul) else (pause)
exit /b %restoreResult%
