$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
$pidFile = Join-Path $projectRoot ".grijs-gebied-server.pid"

try {
  if (-not (Test-Path -LiteralPath $pidFile)) {
    Write-Host "Grijs Gebied was al gestopt." -ForegroundColor Green
    exit 0
  }

  $serverPidText = (Get-Content -LiteralPath $pidFile -Raw).Trim()
  if ($serverPidText -notmatch "^\d+$") {
    throw "Het opgeslagen servernummer is ongeldig. Verwijder .grijs-gebied-server.pid en probeer opnieuw."
  }

  $serverPid = [int]$serverPidText
  $process = Get-CimInstance Win32_Process -Filter "ProcessId = $serverPid" -ErrorAction SilentlyContinue
  if ($process) {
    $looksLikeLauncher =
      $process.CommandLine -match 'npm(\.cmd)?["'']?\s+run\s+dev' -or
      $process.CommandLine -match "vinext"
    if (-not $looksLikeLauncher) {
      throw "Het opgeslagen proces hoort niet meer bij Grijs Gebied. Het is daarom niet gestopt; verwijder alleen .grijs-gebied-server.pid."
    }

    & taskkill.exe /PID $serverPid /T /F | Out-Null
    if ($LASTEXITCODE -ne 0) {
      throw "De lokale server kon niet worden afgesloten."
    }
  }

  Remove-Item -LiteralPath $pidFile -Force
  Write-Host "Grijs Gebied is gestopt." -ForegroundColor Green
  exit 0
}
catch {
  Write-Host $_.Exception.Message -ForegroundColor Red
  exit 1
}
