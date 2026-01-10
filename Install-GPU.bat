@echo off
cd /d "%~dp0"
echo ===================================================
echo     LoRA Toolset AI - GPU Installer (NVIDIA)
echo ===================================================
echo.
echo [REQUIREMENTS]
echo 1. NVIDIA GPU with up-to-date drivers.
echo (We will automatically download necessary CUDA libraries)
echo.
pause

echo [1/3] Checking System Prerequisites...
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed.
    pause
    exit
)
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed.
    pause
    exit
)

echo.
echo [2/3] Setting up GPU Environment...
cd backend
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)
call venv\Scripts\activate

echo Installing GPU dependencies...
:: First uninstall conflicting packages if any to ensure clean state
pip uninstall -y onnxruntime onnxruntime-gpu rembg insightface
pip install -r requirements-gpu.txt

if %errorlevel% neq 0 (
    echo [ERROR] Failed to install GPU dependencies.
    pause
    exit
)
cd ..

echo.
echo [3/3] Installing Frontend...
if not exist "node_modules" call npm install

echo.
echo ===================================================
echo    GPU Installation Complete!
echo    Run 'Launcher.bat' to start.
echo ===================================================
pause
