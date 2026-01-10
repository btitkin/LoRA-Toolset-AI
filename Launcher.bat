@echo off
cd /d "%~dp0"
echo ===================================================
echo       Target LoRA Toolset AI - Unified Launcher
echo ===================================================
echo Current Directory: %CD%
echo.

echo [CHECK] Verifying Prerequisites...

:: Check Python
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed or not in PATH.
    echo Please install Python 3.10+ and reload.
    pause
    goto :end
)

:: Check Node
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Please install Node.js LTS and reload.
    pause
    goto :end
)

echo.
echo [1/4] Checking Frontend Dependencies...
if not exist "node_modules" (
    echo Node modules not found. Running installer...
    call Install-dependencies.bat
)

echo.
echo [2/4] Starting React Frontend...
start "LoRA Toolset Frontend" cmd /k "npm run dev"

echo.
echo [3/4] Starting Python Backend (VENV)...
cd backend
if not exist "venv" (
    echo [WARNING] venv not found. Creating it...
    python -m venv venv
    call venv\Scripts\activate
    pip install -r requirements.txt
) else (
    call venv\Scripts\activate
)

echo [INFO] Environment:
python --version
echo.

echo Launching Uvicorn Server...
start "LoRA Toolset Backend" cmd /k "python -m uvicorn server:app --reload --host 0.0.0.0 --port 8000"
cd ..

echo.
echo [4/4] Waiting for servers to initialize...
timeout /t 5 /nobreak >nul

echo Opening App in Browser...
start http://localhost:3000

echo.
echo ===================================================
echo    System Running!
echo ===================================================

:end
pause
