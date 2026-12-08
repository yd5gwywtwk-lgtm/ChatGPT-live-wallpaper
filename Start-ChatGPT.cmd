@echo off
powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -File "%~dp0scripts\Launch.ps1" -Console
if errorlevel 1 pause
