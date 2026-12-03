<#
  StatusNeo Data Studio launcher for Windows (PowerShell).

    .\run.ps1            build and start everything with Docker
    .\run.ps1 -Ai        same, plus a local AI model for "Ask your question"
    .\run.ps1 stop       stop the services (data is kept)

  The first run creates a .env file with new random secrets.
#>

param(
  [string]$Command = "start",
  [switch]$Ai
)

$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot


function Write-Step([string]$Message) {
  Write-Host "[statusneo] $Message" -ForegroundColor Yellow
}


function New-Secret {
  $bytes = New-Object byte[] 32
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  return ([BitConverter]::ToString($bytes) -replace "-", "").ToLower()
}


function Initialize-EnvFile {
  if (Test-Path ".env") {
    return
  }

  Write-Step "Creating .env with new random secrets"
  $port = if ($env:PORT) { $env:PORT } else { "5050" }
  @(
    "PORT=$port",
    "REDASH_COOKIE_SECRET=$(New-Secret)",
    "REDASH_SECRET_KEY=$(New-Secret)"
  ) | Set-Content -Path ".env" -Encoding ascii
}


function Add-AiSettings {
  $model = if ($env:AI_MODEL) { $env:AI_MODEL } else { "qwen2.5-coder:1.5b" }
  $content = Get-Content ".env" -Raw
  if ($content -notmatch "REDASH_AI_SQL_BASE_URL=") {
    Write-Step "Adding the local AI settings to .env (model $model)"
    @(
      "REDASH_AI_SQL_BASE_URL=http://ollama:11434/v1",
      "REDASH_AI_SQL_MODEL=$model"
    ) | Add-Content -Path ".env" -Encoding ascii
  }
  return $model
}


function Get-Port {
  $line = Get-Content ".env" | Where-Object { $_ -like "PORT=*" } | Select-Object -First 1
  if ($line) { return $line.Split("=")[1] }
  return "5000"
}


switch ($Command) {
  "start" {
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
      throw "Docker is not installed or not on the PATH."
    }

    Initialize-EnvFile

    Write-Step "Building the images (the compiled web interface is included)"
    docker compose build

    Write-Step "Creating the database tables"
    docker compose run --rm server create_db

    if ($Ai) {
      $model = Add-AiSettings
      Write-Step "Starting the services with the local AI"
      docker compose --profile ai up -d
      Write-Step "Downloading the AI model $model (one time, about 1 GB for the default)"
      docker compose --profile ai exec ollama ollama pull $model
    }
    else {
      Write-Step "Starting the services"
      docker compose up -d
    }

    $port = Get-Port
    Write-Host ""
    Write-Step "StatusNeo Data Studio is running at http://localhost:$port"
    Write-Step "Open it, press 'Launch Platform' and create your admin account."
  }

  "stop" {
    docker compose --profile ai down
    Write-Step "Stopped"
  }

  default {
    Write-Host "Usage: .\run.ps1 [start|stop]"
  }
}
