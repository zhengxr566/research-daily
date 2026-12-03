@echo off
rem ============================================================
rem  Research Daily - double-click to start the website
rem  First run: sets up Node packages and the Python venv.
rem  Then starts the dev server and opens http://localhost:3000
rem  Close this window (or press Ctrl+C) to stop the server.
rem ============================================================
setlocal
cd /d "%~dp0"
title Research Daily
set PORT=3000

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found. Install it from https://nodejs.org and run this file again.
  pause
  exit /b 1
)

if not exist "node_modules\next" (
  echo [setup] Installing website packages ^(npm install^), first run only...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

if not exist ".venv\Scripts\python.exe" (
  where python >nul 2>nul
  if errorlevel 1 (
    echo [warn] Python not found - the website will still run, but the paper pipeline needs Python 3.10+.
  ) else (
    echo [setup] Creating Python environment ^(.venv^), first run only...
    python -m venv .venv
    ".venv\Scripts\python.exe" -m pip install -q --disable-pip-version-check -r pipeline\requirements.txt
  )
)

if not exist ".env" if exist ".env.example" copy ".env.example" ".env" >nul

netstat -ano | findstr /r /c:":%PORT% .*LISTENING" >nul
if not errorlevel 1 (
  echo [info] Port %PORT% is already in use - opening the site that is already running.
  start "" "http://localhost:%PORT%/"
  timeout /t 3 >nul
  exit /b 0
)

echo.
echo  Research Daily is starting at http://localhost:%PORT%/
echo  The browser opens automatically. Close this window to stop.
echo.
start "" /min cmd /c "timeout /t 8 /nobreak >nul & start "" http://localhost:%PORT%/"
call npm run dev -- -p %PORT%

echo.
echo Server stopped.
pause
