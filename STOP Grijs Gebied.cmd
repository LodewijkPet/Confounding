@echo off
setlocal
title Grijs Gebied stoppen

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\stop-grijs-gebied.ps1"

if errorlevel 1 (
  echo.
  echo Grijs Gebied kon niet netjes worden gestopt.
  echo.
  pause
) else (
  powershell.exe -NoProfile -Command "Start-Sleep -Seconds 2"
)

endlocal
