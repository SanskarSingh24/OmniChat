$ErrorActionPreference = "Stop"

$RootDir = $PSScriptRoot
$ActivateScript = Join-Path $RootDir ".venv\Scripts\Activate.ps1"
$FrontendDir = Join-Path $RootDir "frontend"

# 1. Check and activate root virtual environment (.venv)
if (-not (Test-Path $ActivateScript)) {
    Write-Host "Missing root virtual environment (.venv)." -ForegroundColor Red
    Write-Host "Run these commands from the repository root first:" -ForegroundColor Yellow
    Write-Host "  python -m venv .venv"
    Write-Host "  .\.venv\Scripts\Activate.ps1"
    Write-Host "  pip install -r requirements.txt"
    exit 1
}

. $ActivateScript

# 2. Launch FastAPI Backend (port 8000) in a new PowerShell window
$BackendCommand = "`$Host.UI.RawUI.WindowTitle = 'OmniChat Backend'; . '$ActivateScript'; uvicorn app.main:app --app-dir backend --reload --port 8000"
Start-Process powershell.exe -WorkingDirectory $RootDir -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $BackendCommand)

# Wait briefly before starting frontend
Start-Sleep -Seconds 2

# 3. Launch Vite Frontend (port 5173) in a new PowerShell window
$FrontendCommand = "`$Host.UI.RawUI.WindowTitle = 'OmniChat Frontend'; npm.cmd run dev"
Start-Process powershell.exe -WorkingDirectory $FrontendDir -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $FrontendCommand)

Write-Host ""
Write-Host "OmniChat local servers launched (.venv -> Backend -> Frontend):" -ForegroundColor Green
Write-Host "  Backend Health : http://localhost:8000/api/v1/health"
Write-Host "  Frontend App   : http://localhost:5173"
Write-Host ""
