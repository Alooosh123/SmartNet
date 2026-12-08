@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0"
if not exist backend\app.py goto :failed
if not exist frontend\package-lock.json goto :failed
where node.exe >nul 2>&1 || goto :failed
where npm.cmd >nul 2>&1 || goto :failed
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=12)?0:1)" || goto :failed
if not exist backend\.env copy ".env.example" "backend\.env" >nul
if not exist frontend\.env.local copy "frontend\.env.example" "frontend\.env.local" >nul
powershell -NoProfile -Command "foreach($p in 8000,5173){if(Get-NetTCPConnection -State Listen -LocalPort $p -ErrorAction SilentlyContinue){Write-Host ('Port in use: '+$p);exit 1}};exit 0" || goto :failed
if not exist backend\.venv\Scripts\python.exe (
 py -3.11 -m venv backend\.venv
 if errorlevel 1 python -m venv backend\.venv
)
pushd backend
.venv\Scripts\python.exe -c "import sys;sys.exit(0 if sys.version_info>=(3,11) else 1)" || goto :failed
.venv\Scripts\python.exe -m pip install -r requirements-dev.txt || goto :failed
.venv\Scripts\python.exe -c "from config.settings import settings as s; import sys;sys.exit(0 if s.ENVIRONMENT.lower()=='development' and s.DATABASE_URL.startswith('sqlite') and s.MIKROTIK_DEMO_MODE and s.PAYMENT_PROVIDER_MODE=='manual' and not s.WALLET_AUTO_ACTIVATION_ENABLED else 1)" || goto :failed
popd
pushd frontend
call npm ci --no-fund || goto :failed
popd
start "SmartNet Backend" /D "%~dp0backend" "%ComSpec%" /k ".venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8000"
powershell -NoProfile -Command "for($i=0;$i -lt 60;$i++){try{$r=Invoke-RestMethod 'http://127.0.0.1:8000/api/health/ready' -TimeoutSec 2;if($r.status -eq 'ready' -and $r.database -eq 'connected'){exit 0}}catch{};Start-Sleep -Seconds 1};exit 1" || goto :failed
set "VITE_API_BASE_URL=http://127.0.0.1:8000"
start "SmartNet Frontend" /D "%~dp0frontend" "%ComSpec%" /k "npm run dev -- --host 127.0.0.1 --port 5173 --strictPort"
powershell -NoProfile -Command "for($i=0;$i -lt 60;$i++){try{$r=Invoke-WebRequest 'http://127.0.0.1:5173' -UseBasicParsing -TimeoutSec 2;if($r.StatusCode -eq 200){exit 0}}catch{};Start-Sleep -Seconds 1};exit 1" || goto :failed
start "" "http://127.0.0.1:5173"
echo Local development ready. Ctrl+C in both server windows to stop.
pause
exit /b 0
:failed
echo Setup failed. Check prerequisites, port conflicts, local demo configuration and server windows.
echo Existing database and configuration have not been intentionally overwritten.
pause
exit /b 1
