@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Set-Intro-Language.ps1" %*
if errorlevel 1 (
    pause
    exit /b 1
)
if "%~1"=="" pause
