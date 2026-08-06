param(
  [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
$appUrl = "http://localhost:3001/"
$pidFile = Join-Path $projectRoot ".grijs-gebied-server.pid"
$outputLog = Join-Path $projectRoot ".grijs-gebied-server.log"
$errorLog = Join-Path $projectRoot ".grijs-gebied-server-error.log"

function Test-GrijsGebied {
  try {
    $response = Invoke-WebRequest -UseBasicParsing -Uri $appUrl -TimeoutSec 2
    return (
      $response.StatusCode -ge 200 -and
      $response.StatusCode -lt 500 -and
      $response.Content -match "Grijs Gebied"
    )
  }
  catch {
    return $false
  }
}

function Open-GrijsGebied {
  if (-not $NoBrowser) {
    Start-Process $appUrl
  }
  Write-Host ""
  Write-Host "Grijs Gebied is klaar." -ForegroundColor Green
  Write-Host "De app staat op $appUrl"
  Write-Host "Dubbelklik later op 'STOP Grijs Gebied.cmd' om de lokale server te stoppen."
}

try {
  Write-Host "Grijs Gebied wordt gestart..." -ForegroundColor Cyan

  if (Test-GrijsGebied) {
    Write-Host "De app draaide al; de bestaande versie wordt geopend."
    Open-GrijsGebied
    exit 0
  }

  $node = Get-Command node.exe -ErrorAction SilentlyContinue
  $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
  if (-not $node -or -not $npm) {
    throw "Node.js ontbreekt. Installeer eerst Node.js 22 of nieuwer vanaf https://nodejs.org/ en dubbelklik daarna opnieuw op START Grijs Gebied.cmd."
  }

  $nodeVersionText = (& $node.Source --version).Trim().TrimStart("v")
  $nodeVersion = [version]$nodeVersionText
  if ($nodeVersion -lt [version]"22.13.0") {
    throw "Node.js $nodeVersionText is te oud. Installeer Node.js 22.13 of nieuwer vanaf https://nodejs.org/."
  }

  $vinext = Join-Path $projectRoot "node_modules\.bin\vinext.cmd"
  if (-not (Test-Path -LiteralPath $vinext)) {
    Write-Host "Eerste gebruik: de benodigde onderdelen worden eenmalig klaargezet."
    Push-Location $projectRoot
    try {
      & $npm.Source install
      if ($LASTEXITCODE -ne 0) {
        throw "Het klaarzetten van de onderdelen is mislukt."
      }
    }
    finally {
      Pop-Location
    }
  }

  if (Test-Path -LiteralPath $pidFile) {
    $oldPidText = (Get-Content -LiteralPath $pidFile -Raw).Trim()
    if ($oldPidText -match "^\d+$") {
      $oldProcess = Get-Process -Id ([int]$oldPidText) -ErrorAction SilentlyContinue
      if ($oldProcess) {
        Write-Host "Een eerdere start is nog bezig; er wordt even gewacht."
        for ($second = 0; $second -lt 20; $second++) {
          if (Test-GrijsGebied) {
            Open-GrijsGebied
            exit 0
          }
          Start-Sleep -Seconds 1
        }
        throw "Een eerdere lokale server reageert niet. Dubbelklik eerst op STOP Grijs Gebied.cmd en probeer het daarna opnieuw."
      }
    }
  }

  $server = Start-Process `
    -FilePath $npm.Source `
    -ArgumentList @("run", "dev", "--", "--port", "3001") `
    -WorkingDirectory $projectRoot `
    -WindowStyle Hidden `
    -RedirectStandardOutput $outputLog `
    -RedirectStandardError $errorLog `
    -PassThru

  Set-Content -LiteralPath $pidFile -Value $server.Id -Encoding ascii
  Write-Host "De onderwijsomgeving wordt geladen..."

  for ($second = 0; $second -lt 90; $second++) {
    if (Test-GrijsGebied) {
      Open-GrijsGebied
      exit 0
    }
    if ($server.HasExited) {
      $details = if (Test-Path -LiteralPath $errorLog) {
        (Get-Content -LiteralPath $errorLog -Tail 12) -join [Environment]::NewLine
      } else {
        "Geen verdere foutinformatie beschikbaar."
      }
      throw "De lokale server stopte tijdens het starten.`n$details"
    }
    Start-Sleep -Seconds 1
  }

  throw "Het starten duurde langer dan verwacht. Dubbelklik op STOP Grijs Gebied.cmd en probeer het opnieuw."
}
catch {
  Write-Host ""
  Write-Host $_.Exception.Message -ForegroundColor Red
  exit 1
}
