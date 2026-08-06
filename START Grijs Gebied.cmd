@echo off
setlocal
title Grijs Gebied starten

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-grijs-gebied.ps1"

if errorlevel 1 (
  echo.
  echo Grijs Gebied kon niet worden gestart.
  echo Lees de melding hierboven of vraag de beheerder om hulp.
  echo.
  pause
)

endlocal
