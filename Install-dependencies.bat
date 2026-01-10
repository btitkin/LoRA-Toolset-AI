@echo off
cd /d "%~dp0"
echo ===================================================
echo     LoRA Toolset AI - Dependency Installer (v2)
echo ===================================================

echo.
echo [1/4] Checking System Prerequisites...

python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed or not in PATH.
    echo Please install Python 3.10+ from python.org and try again.
    pause
    exit
) else (
    echo [OK] Python is available.
)

node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Please install Node.js (LTS version) from nodejs.org and try again.
    pause
    exit
) else (
    echo [OK] Node.js is available.
)

echo.
echo [2/4] Setting up Python Virtual Environment (venv)...
cd backend
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to create venv.
        pause
        exit
    )
    echo [OK] venv created.
) else (
    echo [OK] venv already exists.
)

echo Activating venv and installing dependencies...
call venv\Scripts\activate
pip install --upgrade pip
pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install Python dependencies.
    pause
    exit
)
echo [OK] Python dependencies installed in venv.
call deactivate
cd ..

echo.
echo [3/4] Installing Frontend Node Modules...
if exist "node_modules" (
    echo node_modules already exists. Updating...
) else (
    echo node_modules not found. Installing fresh...
)
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install Node.js dependencies.
    pause
    exit
)
echo [OK] Frontend dependencies installed.

echo.
echo ===================================================
echo    Installation Complete! 
echo    Run 'Launcher.bat' to start the app.
echo ===================================================
pause
