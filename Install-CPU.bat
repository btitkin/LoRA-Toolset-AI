@echo off
cd /d "%~dp0"
echo ===================================================
echo     LoRA Toolset AI - CPU Installer (Universal)
echo ===================================================
echo.
echo This version works on ANY computer (no GPU needed).
echo Face Swap and BG Removal might be slower.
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
echo [2/3] Setting up CPU Environment...
cd backend
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)
call venv\Scripts\activate

echo Installing CPU dependencies...
:: First uninstall conflicting packages if any
pip uninstall -y onnxruntime-gpu rembg[gpu]
pip install -r requirements-cpu.txt

if %errorlevel% neq 0 (
    echo [ERROR] Failed to install CPU dependencies.
    pause
    exit
)
cd ..

echo.
echo [3/3] Installing Frontend...
if not exist "node_modules" call npm install

echo.
echo ===================================================
echo    CPU Installation Complete!
echo    Run 'Launcher.bat' to start.
echo ===================================================
pause
